import argparse
import datetime as dt
import json
import pathlib
import re
import secrets
import subprocess
import sys

ROOT = pathlib.Path.cwd()
TYPES = {'change_published','finding','question','answer','review','test_result','integration_result','blocker','final_candidate','final_result'}
COMMON = {'protocol_version','event_id','event_type','group_id','person_id','created_at','related_events'}


def git_result(*args):
    return subprocess.run(['git', *args], cwd=ROOT, text=True, capture_output=True)


def git(*args, check=True):
    p = git_result(*args)
    if check and p.returncode:
        raise RuntimeError(f"git {' '.join(args)}: {p.stderr.strip()}")
    return p.stdout.strip()


def read(path):
    return json.loads((ROOT/path).read_text(encoding='utf-8'))


def config():
    c=read('.group/group.json')
    if not {'protocol_version','group_id','canonical_branch','assignment_file'} <= c.keys():
        raise ValueError('Invalid group configuration')
    return c


def identity():
    p=ROOT/'.group/local/identity.json'
    if not p.exists():
        raise RuntimeError('Set identity with: python -m groupctl identity PERSON_ID')
    ident=json.loads(p.read_text(encoding='utf-8'))['person_id']
    if not (ROOT/f'.group/members/{ident}.json').exists():
        raise RuntimeError('Member descriptor not found')
    return ident


def validate_payload(kind, payload):
    required = {
        'change_published': ('change_id','branch','commit','summary','files_changed','interface_changes','tests_run','known_issues','proposed_for_integration'),
        'finding': ('summary','evidence'), 'question': ('question_id','text','blocking'),
        'answer': ('question_id','text'), 'review': ('change_id','verdict','summary','issues','tests_run'),
        'test_result': ('scope','commit','commands','automated_result','passed','failed','skipped','human_checks_required','summary'),
        'integration_result': ('change_id','target_branch','result','merge_commit','conflicts','conflict_resolution_summary','verification','summary'),
        'blocker': ('summary','requested_action'),
        'final_candidate': ('canonical_commit','candidate_report_path','test_evidence','known_issues'),
        'final_result': ('canonical_commit','final_report_path','test_evidence','known_limitations','initiated_by'),
    }
    if not isinstance(payload,dict): raise ValueError('Payload must be an object')
    missing=set(required[kind])-payload.keys()
    if missing: raise ValueError('Missing event fields: '+', '.join(sorted(missing)))
    for key,allowed in {'verdict':{'accept','accept_with_changes','reject','needs_more_evidence'},'automated_result':{'pass','fail','partial','not_available'},'result':{'success','failed','needs_human'}}.items():
        if key in payload and payload[key] not in allowed: raise ValueError('Invalid '+key)
    for key in ('related_events','files_changed','interface_changes','tests_run','known_issues','evidence','issues','commands','human_checks_required','conflicts','known_limitations'):
        if key in payload and (not isinstance(payload[key],list) or not all(isinstance(v,str) for v in payload[key])): raise ValueError('Invalid list '+key)
    for key in ('passed','failed','skipped'):
        if key in payload and (type(payload[key]) is not int or payload[key]<0): raise ValueError('Invalid count '+key)
    for key in ('blocking','proposed_for_integration'):
        if key in payload and type(payload[key]) is not bool: raise ValueError('Invalid boolean '+key)
    if kind=='integration_result' and (not isinstance(payload['verification'],dict) or not {'build','tests','semantic_review'}<=payload['verification'].keys()): raise ValueError('Missing integration verification')

def event(kind, payload):
    if kind not in TYPES: raise ValueError('Unknown event type')
    validate_payload(kind,payload)
    payload=dict(payload); related=payload.pop('related_events',[])
    c=config(); person=identity()
    now=dt.datetime.now(dt.timezone.utc)
    eid=f'E-{now:%Y%m%dT%H%M%SZ}-{person}-{secrets.token_hex(3)}'
    obj=dict(protocol_version='0.1',event_id=eid,event_type=kind,group_id=c['group_id'],person_id=person,created_at=now.isoformat().replace('+00:00','Z'),related_events=related,**payload)
    path=ROOT/f'.group/events/{eid}.json'; path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    return path


def events():
    # Read immutable records from fetched remote trees without merging feature code.
    found={}
    def ingest(raw, location):
        try:
            e=json.loads(raw)
            if not COMMON <= e.keys() or e['event_type'] not in TYPES or e['group_id']!=config()['group_id']: return
            eid=e['event_id']
            if eid in found and found[eid]!=e: raise RuntimeError('Conflicting immutable event '+eid+' at '+location)
            found[eid]=e
        except (ValueError,KeyError,TypeError):
            print('WARNING: malformed event '+location,file=sys.stderr)
    for ref in git('for-each-ref','--format=%(refname)','refs/remotes/origin').splitlines():
        if ref.endswith('/HEAD'): continue
        for path in git('ls-tree','-r','--name-only',ref,'--','.group/events').splitlines():
            if path.endswith('.json'): ingest(git('show',ref+':'+path),ref+':'+path)
    # Include committed local records; uncommitted files are not public events.
    for path in git('ls-tree','-r','--name-only','HEAD','--','.group/events').splitlines():
        if path.endswith('.json'): ingest(git('show','HEAD:'+path),'HEAD:'+path)
    return sorted(found.values(),key=lambda e:(e['created_at'],e['event_id']))

def new_events():
    cache=ROOT/'.group/local/seen_events.json'
    seen=set(json.loads(cache.read_text(encoding='utf-8'))) if cache.exists() else set()
    return [e for e in events() if e['event_id'] not in seen]

def mark_seen(es):
    cache=ROOT/'.group/local/seen_events.json';cache.parent.mkdir(parents=True,exist_ok=True)
    old=set(json.loads(cache.read_text(encoding='utf-8'))) if cache.exists() else set()
    tmp=cache.with_suffix('.tmp');tmp.write_text(json.dumps(sorted(old|{e['event_id'] for e in es})),encoding='utf-8');tmp.replace(cache)


def publish_event(path):
    rel=str(path.relative_to(ROOT))
    git('add','--',rel)
    git('commit','-m',f'group event: {path.stem}','--',rel)
    git('push','-u','origin',git('branch','--show-current'))


def init(args):
    base=ROOT/'.group'
    for d in ('assignment','members','events','final','local'): (base/d).mkdir(parents=True,exist_ok=True)
    (base/'local/.gitkeep').touch()
    group=base/'group.json'
    if group.exists(): raise RuntimeError('Group already initialized')
    group.write_text(json.dumps(dict(protocol_version='0.1',group_id=args.group,canonical_branch=args.canonical,assignment_file='.group/assignment/assignment.md'),indent=2)+'\n')
    (base/'assignment/assignment.md').write_text('# Group Assignment\n\nReplace with the actual group programming assignment.\n')
    print('Initialized .group/; commit these files to the canonical branch.')


def member(args):
    path=ROOT/f'.group/members/{args.person}.json'
    if path.exists(): raise RuntimeError('Member already exists')
    path.parent.mkdir(parents=True,exist_ok=True)
    obj=dict(protocol_version='0.1',person_id=args.person,display_name=args.name,joined_at=dt.datetime.now(dt.timezone.utc).isoformat())
    path.write_text(json.dumps(obj,indent=2)+'\n')
    print(f'Created {path}; commit and push the membership descriptor.')


def set_identity(args):
    if not (ROOT/f'.group/members/{args.person}.json').exists(): raise RuntimeError('Member must be registered first')
    p=ROOT/'.group/local/identity.json';p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps({'person_id':args.person})+'\n');print(f'Local identity: {args.person}')


def status(args):
    c=config(); print('Group:',c['group_id'],'Person:',identity())
    print('Branch:',git('branch','--show-current'),'Commit:',git('rev-parse','HEAD'))
    print('Uncommitted:\n'+(git('status','--short') or '(clean)'))
    git('fetch','origin')
    target=f"origin/{c['canonical_branch']}"
    if git_result('rev-parse','--verify',target).returncode==0:
        print('Canonical:',git('rev-parse',target))
        print('Behind/ahead:',git('rev-list','--left-right','--count',f'{target}...HEAD'))
    print('New events:',len(new_events()))
    print('Events:',len(events()))
    for e in events()[-8:]: print(e['event_type'],e.get('change_id',''),e['event_id'])


def sync(args):
    print('Before sync:',git('branch','--show-current'),git('rev-parse','HEAD'))
    if git('status','--porcelain'): raise RuntimeError('Working tree not clean; protect unfinished work before sync')
    git('fetch','--all','--tags')
    incoming=new_events()
    print('New group events:')
    for e in incoming: print(e['event_type'],e.get('change_id',''),e['event_id'])
    c=config(); branch=git('branch','--show-current')
    if branch != c['canonical_branch']:
        result=git_result('merge','--no-edit',f"origin/{c['canonical_branch']}")
    else:
        result=git_result('merge','--ff-only',f"origin/{c['canonical_branch']}")
    if result.returncode: raise RuntimeError('Canonical merge failed: '+result.stderr.strip()+' '+result.stdout.strip())
    print('Canonical integration:',result.stdout or 'complete')
    mark_seen(incoming)
    print('Review incoming events and interface assumptions with your AI agent.')


def change(args):
    git('fetch','origin')
    for e in reversed(events()):
        if e['event_type']=='change_published' and e.get('change_id')==args.change: return e
    raise RuntimeError('Change not found: '+args.change)


def inspect(args):
    e=change(args);print(json.dumps(e,indent=2,ensure_ascii=False))
    git('fetch','origin')
    print('Commit:\n',git('show','--stat','--oneline',e['commit']))
    print('Diff:\n',git('show','--format=fuller',e['commit']))


def pub(args):
    branch=git('branch','--show-current')
    if not re.fullmatch(r'people/'+re.escape(identity())+r'/.+',branch): raise RuntimeError('PUB requires a personal work branch')
    if git('status','--porcelain'): raise RuntimeError('Commit and inspect local work before publishing')
    git('push','-u','origin',branch)
    commit=git('rev-parse','HEAD')
    cid='C-'+secrets.token_hex(4)
    git('fetch','origin')
    base=git('merge-base',commit,'origin/'+config()['canonical_branch'])
    changed=git('diff','--name-only',base,commit).splitlines()
    path=event('change_published',dict(change_id=cid,branch=branch,commit=commit,summary=args.summary,files_changed=changed,interface_changes=args.interface or [],tests_run=args.test or [],known_issues=args.issue or [],proposed_for_integration=True))
    publish_event(path);print('Published:',cid)


def record(args):
    payload=json.loads(pathlib.Path(args.json).read_text(encoding='utf-8'))
    if not isinstance(payload,dict) or (COMMON-{'related_events'}) & payload.keys(): raise ValueError('Payload must be an object without common envelope fields')
    path=event(args.kind,payload)
    if args.push: publish_event(path)
    print(path)


def integrate(args):
    e=change(args)
    git('fetch','origin')
    print('Integrating',args.change,'from',e['branch'],e['commit'])
    if git('status','--porcelain'): raise RuntimeError('Working tree must be clean')
    if git_result('cat-file','-e',e['commit']+'^{commit}').returncode != 0:
        raise RuntimeError('Referenced commit not available locally')
    print('Inspect change before integration with: python -m groupctl inspect',args.change)
    result=git_result('merge','--no-ff','--no-edit',e['commit'])
    if git('ls-files','-u'):
        print('Conflict files:\n',git('diff','--name-only','--diff-filter=U'))
        raise RuntimeError('Conflict: AI/human must inspect both intents and resolve, then verify and record integration_result')
    if result.returncode: raise RuntimeError('Merge failed: '+result.stderr.strip()+' '+result.stdout.strip())
    if git_result('merge-base','--is-ancestor',e['commit'],'HEAD').returncode != 0:
        raise RuntimeError('Commit incorporation not verified')
    print(result.stdout or 'Merged')
    print('Run build/tests and semantic review, then publish integration_result via record.')


def main():
    p=argparse.ArgumentParser(prog='groupctl');sub=p.add_subparsers(dest='cmd',required=True)
    s=sub.add_parser('init');s.add_argument('--group',required=True);s.add_argument('--canonical',default='main');s.set_defaults(func=init)
    s=sub.add_parser('member');s.add_argument('person');s.add_argument('name');s.set_defaults(func=member)
    s=sub.add_parser('identity');s.add_argument('person');s.set_defaults(func=set_identity)
    for name,fn in [('status',status),('sync',sync)]:sub.add_parser(name).set_defaults(func=fn)
    s=sub.add_parser('inspect');s.add_argument('change');s.set_defaults(func=inspect)
    s=sub.add_parser('integrate');s.add_argument('change');s.set_defaults(func=integrate)
    s=sub.add_parser('pub');s.add_argument('--summary',required=True);s.add_argument('--interface',action='append');s.add_argument('--test',action='append');s.add_argument('--issue',action='append');s.set_defaults(func=pub)
    s=sub.add_parser('record');s.add_argument('kind',choices=sorted(TYPES));s.add_argument('json');s.add_argument('--push',action='store_true');s.set_defaults(func=record)
    a=p.parse_args()
    try:a.func(a)
    except (RuntimeError,ValueError,subprocess.CalledProcessError) as exc: print('ERROR:',exc,file=sys.stderr);sys.exit(1)

if __name__=='__main__':main()
