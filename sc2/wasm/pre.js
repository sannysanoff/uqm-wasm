Module.preRun ||= [];

Module.preRun.push(function () {
    // The stock shell's "Fullscreen" button calls Browser.requestFullscreen(),
    // which resizes the canvas from canvas.widthNative/heightNative. Nothing in
    // this build sets those, so they are undefined and the drawing buffer ends
    // up 0x0: black screen on entering fullscreen (audio keeps playing), and it
    // stays 0x0 after leaving it. Re-seed them from the live buffer each time we
    // request fullscreen while windowed.
    //
    // UQM renders at a fixed logical size, so the drawing buffer must not follow
    // the display: growing it leaves the picture off-centre. Always keep it
    // native and let CSS letterbox the upscale, whatever the "Resize canvas"
    // checkbox says.
    const requestFullscreen = Module.requestFullscreen;
    if (typeof requestFullscreen === 'function') {
        Module.requestFullscreen = function (lockPointer) {
            const canvas = Module.canvas;
            if (canvas && canvas.width > 0 && !document.fullscreenElement) {
                canvas.widthNative = canvas.width;
                canvas.heightNative = canvas.height;
            }
            return requestFullscreen.call(Module, lockPointer, false);
        };
    }

    let persistRequested = false;

    function requestPersistentStorage() {
        if (navigator.storage && navigator.storage.persist) {
            return navigator.storage.persist().then(isPersisted => {
                if (isPersisted) {
                    console.log("Persistent storage request was accepted.");
                } else {
                    throw "Persistent storage request was rejected.";
                }
            });
        } else {
            return Promise.reject("Persistent storage not supported by browser.");
        }
    }

    // Called from C code: uio_fclose()
    window.wasm_syncfs = () => {
        FS.syncfs( /*populate=*/ false, err => {
            if (err) {
                alert("Saving to IndexedDB failed, saved game & preferences will not be persistent.\n" + err);
            } else {
                console.log("Saved files to browser IndexedDB.");
            }
        });

        if (!persistRequested) {
            requestPersistentStorage().catch(err => {
                alert("Warning: Browser may delete saved games & preferences after inactivity.\n" + err);
            });
            persistRequested = true;
        }
    };

    addRunDependency("syncfs");

    FS.mkdir("/home/web_user/.uqm");
    FS.mount(IDBFS, {}, "/home/web_user/.uqm");
    FS.syncfs( /*populate=*/ true, err => {
        if (err) {
            alert("Populating from IndexedDB failed, saved game & preferences will not be persistent.\n" + err);
        } else {
            removeRunDependency("syncfs");
            console.log("Loaded files from browser IndexedDB.");
        }
    });
});
