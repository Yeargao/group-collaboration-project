"""Regression: direct file:// opening must render, not leave a silent blank canvas."""
from pathlib import Path
import json, tempfile, shutil
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'index.html').as_uri())
    page.locator('[data-node="A"]').wait_for()
    assert page.locator('[data-node]').count()==5
    assert page.locator('[data-visual-edge]').count()==6
    assert page.locator('html').get_attribute('data-smd-ready')=='true'
    # No auto layout or data loss on reopen of a valid saved empty graph.
    empty={"version":1,"graph":{"nodes":[],"regions":[],"edges":[]},"layout":{"positions":{},"regions":{},"routes":{}}}
    page.evaluate("(data)=>localStorage.setItem('smd-document-v1',JSON.stringify(data))",empty)
    page.reload()
    page.wait_for_function("document.documentElement.dataset.smdReady==='true'")
    assert page.locator('[data-node]').count()==0
    assert 'empty' in page.locator('#status').inner_text()
    page.once('dialog',lambda d:d.accept())
    page.locator('#sample').click()
    page.locator('[data-node="A"]').wait_for()
    assert page.evaluate("JSON.parse(localStorage.getItem('smd-document-v1')).graph.nodes.length")==0
    # Malformed saved data is not silently overwritten.
    page.evaluate("localStorage.setItem('smd-document-v1','broken-json')")
    page.reload()
    page.locator('[data-node="A"]').wait_for()
    assert 'not been overwritten' in page.locator('#status').inner_text()
    assert page.evaluate("localStorage.getItem('smd-document-v1')")=='broken-json'
    assert not errors,errors
    # A missing script must produce a useful error instead of a silent canvas.
    with tempfile.TemporaryDirectory() as td:
        path=Path(td)/'index.html'
        shutil.copyfile(root/'index.html',path)
        broken=browser.new_page()
        broken.goto(path.as_uri())
        broken.wait_for_function("document.getElementById('status').textContent.includes('could not load')")
        assert broken.locator('[data-node]').count()==0
    browser.close()
print('PASS: file:// startup, default nodes/edges, saved-empty recovery, corrupted storage preservation, missing-script message.')
