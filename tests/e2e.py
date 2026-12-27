"""Browser checks. Serve page/ on :8123 first (npm run build:page; python3 -m http.server 8123 -d page)."""
import sys
from playwright.sync_api import sync_playwright
URL="http://localhost:8123/"; out=sys.argv[1] if len(sys.argv)>1 else "/tmp"; bad=[]
def ok(name,c):
    print(("PASS " if c else "FAIL ")+name)
    if not c: bad.append(name)
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist","--enable-unsafe-swiftshader"])
    c=b.new_context(viewport={"width":1440,"height":860}); pg=c.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:300])); pg.on("console",lambda m:errs.append(m.text[:300]) if m.type=="error" else None)
    pg.goto(URL); pg.wait_for_selector("canvas"); pg.wait_for_timeout(3500)
    ok("starts simulating", "Simulating" in pg.locator(".st").inner_text())
    T=lambda n: pg.get_by_role("tab",name=n)
    T("Surroundings").click(); pg.locator("#e-distance").fill("20"); T("Serial").click(); pg.wait_for_timeout(4500)
    ok("slider changes firmware behaviour", "Distance: 20.0 cm" in pg.locator(".ser").inner_text() and pg.locator(".ser").inner_text().rstrip().endswith("Pump: off"))
    pg.get_by_role("button",name="Top view").click(); pg.wait_for_timeout(800)
    # find pins by sweeping the pointer until the crosshair cursor appears
    box=pg.locator(".cv canvas").bounding_box(); hits=[]
    for y in range(int(box["y"])+60,int(box["y"]+box["height"])-30,7):
        for x in range(int(box["x"])+30,int(box["x"]+box["width"])-20,9):
            pg.mouse.move(x,y)
            if pg.evaluate("document.body.style.cursor")=="crosshair":
                t=pg.locator(".pl").all_inner_texts(); hits.append((x,y,t))
        if len({h[2][0] for h in hits if h[2]})>6: break
    ok("pins respond in 3D", len(hits)>2)
    n0=int(T("Wires").inner_text().split()[-1]); h=hits[0]; others={q[2][0]:q for q in hits if q[2] and h[2] and q[2][0]!=h[2][0]}
    pg.mouse.click(h[0],h[1]); pg.wait_for_timeout(300); ok("first pin starts a wire", pg.locator(".hint").count()==1)
    # a pair may already be wired, which the app reports instead of adding a second wire
    for k in others.values():
        if pg.locator(".hint").count()==0: pg.mouse.click(h[0],h[1]); pg.wait_for_timeout(200)
        pg.mouse.click(k[0],k[1]); pg.wait_for_timeout(400); print("  tried",h[2],k[2],pg.locator(".toast").inner_text())
        if int(T("Wires").inner_text().split()[-1])>n0: break
    n1=int(T("Wires").inner_text().split()[-1]); ok("second pin joins them", n1==n0+1)
    pg.get_by_role("button",name="Undo").click(); ok("undo removes it", int(T("Wires").inner_text().split()[-1])==n0)
    # dangerous wire by the list
    T("Wires").click(); L=lambda s: pg.locator(s)
    L("#wa").select_option(label="5 V supply +"); L("#wb").select_option(label="5 V supply −"); pg.get_by_role("button",name="Connect",exact=True).click(); pg.wait_for_timeout(300)
    ok("short circuit warns", "Short circuit" in L(".toast").inner_text()); ok("run is blocked", pg.get_by_role("button",name="Run",exact=True).is_disabled())
    T("Checks").click(); pg.wait_for_timeout(300); pg.screenshot(path=f"{out}/danger.png"); pg.get_by_role("button",name="Undo").click()
    # drag
    pos=lambda: pg.evaluate("JSON.parse(localStorage.getItem('ev:draft:work')).bench.parts.find(p=>p.uid=='rel')")
    pg.wait_for_timeout(700); a=pos(); nm=pg.locator(".nm",has_text="Relay").bounding_box(); x,y=nm["x"]+nm["width"]/2,nm["y"]-45
    pg.mouse.move(x,y); pg.mouse.down(); pg.mouse.move(x-20,y+25,steps=4); pg.mouse.move(x-60,y+40,steps=6); pg.mouse.up(); pg.wait_for_timeout(900); z=pos(); ok("part drags", (a["x"],a["z"])!=(z["x"],z["z"]))
    ok("selected part shows pins", "Pins" in L(".right").inner_text())
    # editor + error line
    T("Code").click(); pg.wait_for_timeout(300); L(".monaco-editor, #code-plain").first.click(); pg.keyboard.press("Control+Home"); pg.keyboard.type("oops "); pg.wait_for_timeout(300)
    pg.get_by_role("button",name="Run",exact=True).click(); pg.wait_for_timeout(400); ok("code error names its line","Line" in L(".note.bad").first.inner_text())
    pg.get_by_role("button",name="Generate from wiring").click(); pg.get_by_role("button",name="Run",exact=True).click(); pg.wait_for_timeout(1500); ok("regenerated code runs","Simulating" in L(".st").inner_text())
    pg.locator(".top").get_by_role("button",name="Save").click(); pg.wait_for_timeout(500); pg.reload(); pg.wait_for_selector("canvas"); pg.get_by_role("button",name="Projects",exact=True).click(); pg.wait_for_timeout(500)
    ok("project is still saved after reload", L(".sv li").count()==1); pg.screenshot(path=f"{out}/projects.png")
    pg.locator(".tpl li",has_text="Climate").get_by_role("button").click(); pg.wait_for_selector("canvas"); pg.get_by_role("button",name="Run",exact=True).click(); pg.wait_for_timeout(5000); pg.screenshot(path=f"{out}/climate.png")
    for v in ["Components","Circuits","Calculators","Academy","Blueprint"]:
        pg.get_by_role("button",name=v,exact=True).click(); pg.wait_for_timeout(1500); pg.screenshot(path=f"{out}/{v.lower()}.png")
        if v=="Academy":
            T("తెలుగు").click(); ok("Telugu lesson", "వోల్టేజ్" in L(".txt").inner_text()); pg.get_by_role("button",name="I have finished this day").click(); pg.reload(); pg.wait_for_timeout(1500); ok("progress persists","1 of 30" in L("aside").inner_text()); pg.screenshot(path=f"{out}/academy.png")
        if v=="Circuits": L("#netlist").fill("R1 a b 1"); ok("netlist error explained","ground" in L(".note.bad").inner_text())
    m=c.new_page(); m.set_viewport_size({"width":390,"height":844}); m.goto(URL+"#bench"); m.wait_for_timeout(3500); m.screenshot(path=f"{out}/m-bench.png")
    for v in ["Bench","Components","Circuits","Calculators","Academy","Projects","Blueprint"]:
        m.get_by_role("button",name=v,exact=True).click(); m.wait_for_timeout(700); w=m.evaluate("[document.documentElement.scrollWidth, document.querySelector('main').scrollWidth, innerWidth]"); ok(f"phone width: {v} {w}", w[0]<=w[2] and w[1]<=w[2])
        if v in("Calculators","Components"): m.screenshot(path=f"{out}/m-{v.lower()}.png")
    ok("no console errors "+str(errs[:4]), not errs); b.close()
sys.exit(1 if bad else 0)
