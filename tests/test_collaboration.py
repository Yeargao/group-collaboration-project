import json, pathlib, subprocess, tempfile, unittest
from unittest.mock import patch
from groupctl import cli

class CollaborationTest(unittest.TestCase):
    def test_cross_branch_event_discovery(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp); remote=root/'remote.git'; a=root/'a'; b=root/'b'
            def run(cwd,*args):
                return subprocess.run(['git',*args],cwd=cwd,check=True,capture_output=True,text=True).stdout.strip()
            run(root,'init','--bare',str(remote));run(root,'clone',str(remote),str(a))
            run(a,'config','user.name','Test A');run(a,'config','user.email','a@example.invalid')
            run(a,'switch','-c','main')
            (a/'.group').mkdir();(a/'.group/group.json').write_text(json.dumps({'protocol_version':'0.1','group_id':'G','canonical_branch':'main','assignment_file':'assignment.md'}))
            run(a,'add','.');run(a,'commit','-m','config');run(a,'push','-u','origin','main')
            run(root,'clone','-b','main',str(remote),str(b))
            run(a,'switch','-c','people/A/layout');p=a/'.group/events';p.mkdir()
            event={'protocol_version':'0.1','event_id':'E-test','event_type':'finding','group_id':'G','person_id':'A','created_at':'2026-01-01T00:00:00Z','related_events':[],'summary':'test','evidence':[]}
            (p/'E-test.json').write_text(json.dumps(event));run(a,'add','.');run(a,'commit','-m','event');run(a,'push','-u','origin','people/A/layout');run(b,'fetch','origin')
            with patch.object(cli,'ROOT',b):
                self.assertEqual(cli.events(),[event]);self.assertFalse((b/'.group/events').exists())
                self.assertEqual(cli.new_events(),[event]);cli.mark_seen([event]);self.assertEqual(cli.new_events(),[])
                self.assertNotEqual(cli.git_result('cat-file','-e','not-a-commit').returncode,0)
    def test_payload_validation(self):
        with self.assertRaises(ValueError):cli.validate_payload('review',{'verdict':'accept'})
        with self.assertRaises(ValueError):cli.validate_payload('review',{'change_id':'C-1','verdict':'wrong','summary':'x','issues':[],'tests_run':[]})
        cli.validate_payload('answer',{'question_id':'Q-1','text':'yes','related_events':['E-1']})
