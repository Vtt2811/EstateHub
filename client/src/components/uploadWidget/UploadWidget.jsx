import { createContext, useEffect, useId, useRef, useState } from "react";

// Create a context to manage the script loading state
const CloudinaryScriptContext = createContext();

let cloudinaryScriptPromise = null;

const loadCloudinaryScript = () => {
  if (typeof window !== "undefined" && window.cloudinary) {
    return Promise.resolve();
  }
  if (cloudinaryScriptPromise) {
    return cloudinaryScriptPromise;
  }

  cloudinaryScriptPromise = new Promise((resolve, reject) => {
    const existingScript = document.getElementById("uw");
    if (existingScript) {
      if (window.cloudinary) {
        resolve();
        return;
      }
      existingScript.addEventListener("load", () => resolve(), { once: true });
      existingScript.addEventListener("error", (err) => reject(err), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.setAttribute("async", "");
    script.setAttribute("id", "uw");
    script.src = "https://upload-widget.cloudinary.com/global/all.js";
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", (err) => {
      cloudinaryScriptPromise = null;
      reject(err);
    }, { once: true });
    document.body.appendChild(script);
  });

  return cloudinaryScriptPromise;
};

function UploadWidget({ uwConfig, setPublicId, setState, buttonLabel = "Upload" }) {
  const [loaded, setLoaded] = useState(() =>
    typeof window !== "undefined" && Boolean(window.cloudinary)
  );
  const widgetRef = useRef(null);
  const configRef = useRef(uwConfig);
  const setStateRef = useRef(setState);
  configRef.current = uwConfig;
  setStateRef.current = setState;

  // useId gives a stable, unique ID per component instance (React 18+)
  const uniqueId = useId().replace(/:/g, "_");
  const buttonId = `upload_widget_${uniqueId}`;

  useEffect(() => {
    let isMounted = true;
    loadCloudinaryScript()
      .then(() => {
        if (isMounted) setLoaded(true);
      })
      .catch((err) => {
        console.error("Failed to load Cloudinary upload widget:", err);
      });

    return () => {
      isMounted = false;
      if (widgetRef.current && typeof widgetRef.current.destroy === "function") {
        widgetRef.current.destroy();
      }
      widgetRef.current = null;
    };
  }, []);

  const openCloudinaryWidget = () => {
    if (!loaded || !window.cloudinary) return;

    if (!widgetRef.current) {
      widgetRef.current = window.cloudinary.createUploadWidget(
        configRef.current,
        (error, result) => {
          if (!error && result && result.event === "success") {
            const url = result.info.secure_url;
            if (setPublicId && result.info.public_id) {
              setPublicId(result.info.public_id);
            }
            setStateRef.current((prev) =>
              configRef.current?.multiple ? [...prev, url] : [url]
            );
          }
        }
      );
    }

    widgetRef.current.open();
  };

  return (
    <CloudinaryScriptContext.Provider value={{ loaded }}>
      <button
        type="button"
        id={buttonId}
        disabled={!loaded}
        className="w-full py-8 px-4 border-2 border-dashed border-accent-300 rounded-btn text-accent-700 bg-accent-50/50 hover:bg-accent-100/50 hover:border-accent-400 transition-all flex flex-col items-center justify-center gap-3 cursor-pointer group disabled:opacity-60 disabled:cursor-not-allowed"
        onClick={openCloudinaryWidget}
      >
        <div className="p-3 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform duration-300">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-accent-500">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
          </svg>
        </div>
        <span className="font-semibold text-body-sm">
          {loaded ? buttonLabel : "Loading uploader..."}
        </span>
      </button>
    </CloudinaryScriptContext.Provider>
  );
}

export default UploadWidget;
export { CloudinaryScriptContext };
