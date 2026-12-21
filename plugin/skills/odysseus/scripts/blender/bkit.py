# Odysseus Blender kit: runs the checked Blender tools of the MifBlender add-on (MIT, in ./MifBlender) inside Blender,
# limited to the tools listed in bkit.json. Every call goes through the add-on's own router, so each tool refuses a bad
# value with the reason, reads the scene back after it writes, and makes one undo step.
#
# Headless (what scripts/bkit.mjs does):
#   blender -b shot.blend --python bkit.py -- request.json
# Through a Blender connector, with the shot open:
#   import runpy; runpy.run_path(r"<skill>/scripts/blender/bkit.py", init_globals={"BKIT_REQUEST": {...}})
#
# request: {"calls": [{"tool": "camera_frustum_check", "params": {...}}, ...], "out": "result.json", "save": false,
#           "selftest": false}
# Prints one line "BKIT_RESULT <json>" and writes it to "out" when given.
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)


def allowed():
    with open(os.path.join(HERE, "bkit.json"), encoding="utf-8") as fh:
        groups = json.load(fh)["groups"]
    return {t: g for g, v in groups.items() for t in v["tools"]}


def run(request):
    import bpy
    from MifBlender import server
    allow = allowed()
    table = server._op_table()
    out = {"ok": True, "blender": bpy.app.version_string, "file": bpy.data.filepath or None, "results": []}
    if request.get("selftest"):
        missing = sorted(t for t in allow if t not in table)
        out["selftest"] = {"tools": len(allow), "missing": missing}
        out["ok"] = not missing
    for i, c in enumerate(request.get("calls") or []):
        tool, params = c.get("tool"), c.get("params") or {}
        if tool not in allow:
            r = {"ok": False, "error": "'%s' is not one of the Odysseus Blender kit's tools. "
                                       "node scripts/bkit.mjs list shows them." % tool}
        elif not isinstance(params, dict):
            r = {"ok": False, "error": "params for '%s' must be a JSON object" % tool}
        else:
            try:
                r = server._dispatch({"endpoint": tool, "params": dict(params)}, time.perf_counter())
            except Exception as exc:  # a crash inside a tool is a failed call, never a silent pass
                r = {"ok": False, "error": "%s: %s" % (type(exc).__name__, exc)}
        r = dict(r, tool=tool, group=allow.get(tool), step=i + 1)
        out["results"].append(r)
        if not r.get("ok"):
            out["ok"] = False
            if request.get("stopOnError", True):
                break
    if request.get("save") and bpy.data.filepath:
        bpy.ops.wm.save_mainfile()
        out["saved"] = bpy.data.filepath
    text = json.dumps(out, default=str)
    if request.get("out"):
        with open(request["out"], "w", encoding="utf-8") as fh:
            fh.write(text)
    print("BKIT_RESULT " + text)
    return out


if "BKIT_REQUEST" in globals():
    BKIT_RESULT = run(globals()["BKIT_REQUEST"])
elif "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1:]
    with open(args[0], encoding="utf-8") as fh:
        BKIT_RESULT = run(json.load(fh))
