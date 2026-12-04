"""Browser acceptance checks; actual professor/human visual review is separate."""
import json, subprocess, sys, time
from playwright.sync_api import sync_playwright

def saved(page):
    page.locator('#save').click()
    return json.loads(page.evaluate("localStorage.getItem('smd-layout-v1')"))

server=subprocess.Popen([sys.executable,'-m','http.server','8765','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    with sync_playwright() as p:
        browser=p.chromium.launch()
        page=browser.new_page(viewport={'width':1440,'height':900})
        errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
        for attempt in range(20):
            try:
                page.goto('http://127.0.0.1:8765/smd/');break
            except Exception:
                if attempt==19: raise
                time.sleep(.2)
        page.locator('[data-node="A"] circle').wait_for()
        before=saved(page)
        a=page.locator('[data-node="A"] circle')
        a.scroll_into_view_if_needed()
        box=a.bounding_box()
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        page.mouse.down();page.mouse.move(box['x']+box['width']/2+35,box['y']+box['height']/2+25,steps=5);page.mouse.up()
        moved=saved(page)
        assert moved['layout']['positions']['A']!=before['layout']['positions']['A']
        page.locator('#edge').select_option('e1')
        page.locator('#bend').click();page.locator('#bendUp').click()
        manual=saved(page);assert manual['layout']['routes']['e1']
        region=page.locator('[data-region="R"] rect')
        region.click(button='right',position={'x':7,'y':7})
        page.locator('#menuToggle').click()
        assert page.locator('[data-node="R"] circle').count()==1
        assert page.locator('[data-node="B"]').count()==0
        collapsed=saved(page)
        assert collapsed['layout']['positions']==manual['layout']['positions']
        assert collapsed['edges']==manual['edges']
        page.reload()
        assert page.locator('[data-node="R"] circle').count()==1
        assert saved(page)==collapsed
        page.locator('[data-node="R"] circle').click(button='right')
        page.locator('#menuToggle').click()
        assert saved(page)==manual
        page.locator('#nodeId').fill('newNode');page.locator('#parent').select_option('')
        page.locator('#addNode').click()
        page.locator('#source').select_option('A');page.locator('#target').select_option('newNode');page.locator('#addEdge').click()
        added=saved(page);assert any(n['id']=='newNode' for n in added['nodes']);assert any(e['target']=='newNode' for e in added['edges'])
        page.reload();assert saved(page)==added
        for width in (320,360,390,768,1024,1280,1440):
            page.set_viewport_size({'width':width,'height':900})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),width
            assert page.locator('#save').is_visible()
        assert not errors,errors
        browser.close()
        print('Browser E2E passed: drag, bend, collapse/expand, exact reload, add node/edge, seven viewport widths.')
finally:
    server.terminate();server.wait(timeout=10)
