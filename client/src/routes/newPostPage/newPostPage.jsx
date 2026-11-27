import { useState } from "react";
import "./newPostPage.scss";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import apiRequest from "../../lib/apiRequest";
import UploadWidget from "../../components/uploadWidget/UploadWidget";
import { useNavigate } from "react-router-dom";

function NewPostPage() {
  const [value, setValue] = useState("");
  const [images, setImages] = useState([]);
  const [legalDoc, setLegalDoc] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [successNotice, setSuccessNotice] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (legalDoc.length === 0) {
      setError("Legal document is required. Please upload your property deed or proof of ownership before submitting.");
      setLoading(false);
      return;
    }

    const formData = new FormData(e.target);
    const inputs = Object.fromEntries(formData);

    try {
      const res = await apiRequest.post("/posts", {
        postData: {
          title: inputs.title,
          price: parseInt(inputs.price),
          address: inputs.address,
          city: inputs.city,
          bedroom: parseInt(inputs.bedroom),
          bathroom: parseInt(inputs.bathroom),
          type: inputs.type,
          property: inputs.property,
          images: images,
          legalDocument: legalDoc[0],
        },
        postDetail: {
          desc: value,
          utilities: inputs.utilities,
          pet: inputs.pet,
          income: inputs.income,
          size: parseInt(inputs.size),
          school: parseInt(inputs.school),
          bus: parseInt(inputs.bus),
          restaurant: parseInt(inputs.restaurant),
        },
      });
      navigate("/" + res.data.id);
    } catch (err) {
      console.log(err);
      setError(err?.response?.data?.message || "Error creating post");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="section-container py-10 max-w-6xl">
      <h1 className="font-heading text-display-sm text-navy-900 mb-8">Add New Property Listing</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Container */}
        <div className="lg:col-span-2 bg-white rounded-card shadow-card p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="title" className="label-text mb-1 block">Title</label>
                <input id="title" name="title" type="text" placeholder="e.g. Modern Apartment with City View" required className="input-field" />
              </div>
              <div>
                <label htmlFor="price" className="label-text mb-1 block">Price (₹)</label>
                <input id="price" name="price" type="number" min={0} placeholder="1200" required className="input-field" />
              </div>
              <div>
                <label htmlFor="city" className="label-text mb-1 block">City</label>
                <input id="city" name="city" type="text" placeholder="e.g. New York" required className="input-field" />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="address" className="label-text mb-1 block">Street Address</label>
                <input id="address" name="address" type="text" placeholder="123 Main St" required className="input-field" />
              </div>
            </div>

            <div>
              <label className="label-text mb-1 block">Description</label>
              <div className="bg-white rounded-btn border border-navy-200 overflow-hidden">
                <ReactQuill theme="snow" onChange={setValue} value={value} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="bedroom" className="label-text mb-1 block">Bedrooms</label>
                <input min={1} id="bedroom" name="bedroom" type="number" defaultValue={1} className="input-field" />
              </div>
              <div>
                <label htmlFor="bathroom" className="label-text mb-1 block">Bathrooms</label>
                <input min={1} id="bathroom" name="bathroom" type="number" defaultValue={1} className="input-field" />
              </div>
              <div>
                <label htmlFor="size" className="label-text mb-1 block">Size (sqft)</label>
                <input min={0} id="size" name="size" type="number" placeholder="850" className="input-field" />
              </div>
              <div>
                <label htmlFor="type" className="label-text mb-1 block">Type</label>
                <select id="type" name="type" className="select-field">
                  <option value="rent">Rent</option>
                  <option value="buy">Buy</option>
                </select>
              </div>
              <div>
                <label htmlFor="property" className="label-text mb-1 block">Property</label>
                <select id="property" name="property" className="select-field">
                  <option value="apartment">Apartment</option>
                  <option value="house">House</option>
                  <option value="condo">Condo</option>
                  <option value="land">Land</option>
                </select>
              </div>
              <div>
                <label htmlFor="utilities" className="label-text mb-1 block">Utilities Policy</label>
                <select id="utilities" name="utilities" className="select-field">
                  <option value="owner">Owner is responsible</option>
                  <option value="tenant">Tenant is responsible</option>
                  <option value="shared">Shared</option>
                </select>
              </div>
              <div>
                <label htmlFor="pet" className="label-text mb-1 block">Pet Policy</label>
                <select id="pet" name="pet" className="select-field">
                  <option value="allowed">Allowed</option>
                  <option value="not-allowed">Not Allowed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label htmlFor="income" className="label-text mb-1 block">Income Policy</label>
                <input id="income" name="income" type="text" placeholder="e.g. 3x rent" className="input-field" />
              </div>
              <div>
                <label htmlFor="school" className="label-text mb-1 block">School (m)</label>
                <input min={0} id="school" name="school" type="number" placeholder="250" className="input-field" />
              </div>
              <div>
                <label htmlFor="bus" className="label-text mb-1 block">Bus Stop (m)</label>
                <input min={0} id="bus" name="bus" type="number" placeholder="100" className="input-field" />
              </div>
              <div>
                <label htmlFor="restaurant" className="label-text mb-1 block">Restaurant (m)</label>
                <input min={0} id="restaurant" name="restaurant" type="number" placeholder="50" className="input-field" />
              </div>
            </div>

            {error && <p className="text-red-500 text-body-sm bg-red-50 p-3 rounded-btn border border-red-200">{error}</p>}

            <button type="submit" disabled={loading} className="btn-primary w-full !py-3.5">
              {loading ? "Submitting for Verification..." : "Submit Property for Verification"}
            </button>
          </form>
        </div>

        {/* Side Panels */}
        <div className="space-y-6">
          {/* Legal Document Upload Panel (MANDATORY) */}
          <div className="bg-amber-50/60 rounded-card p-6 border-2 border-amber-300 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">📜</span>
              <div>
                <h3 className="font-heading text-base font-bold text-navy-900">
                  Legal Documents <span className="text-red-500">*</span>
                </h3>
                <p className="text-[11px] text-amber-800 font-medium">Mandatory for Admin Verification</p>
              </div>
            </div>

            <div className="bg-white/80 p-3 rounded-btn border border-amber-200 text-xs text-navy-700 space-y-1.5">
              <p className="font-semibold text-amber-900 flex items-center gap-1">
                <span>⚠️</span> Verification & Policy Notice:
              </p>
              <p className="text-navy-600 leading-relaxed text-[11px]">
                Admins manually verify all properties before they are listed publicly. Upload proof of ownership (Title Deed, Sale Agreement, or Tax Receipt).
              </p>
              <p className="text-red-700 font-semibold text-[11px] leading-tight">
                If wrong or invalid documents are uploaded, the property will be deleted and your account will receive a warning or permanent suspension.
              </p>
            </div>

            {legalDoc.length > 0 ? (
              <div className="relative bg-white p-3 rounded-btn border border-green-300 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-green-700 flex items-center gap-1">
                    ✓ Legal Document Attached
                  </span>
                  <button
                    type="button"
                    onClick={() => setLegalDoc([])}
                    className="text-red-500 hover:text-red-700 text-xs font-bold px-2 py-0.5 rounded hover:bg-red-50"
                  >
                    Remove / Change
                  </button>
                </div>
                <a
                  href={legalDoc[0]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-accent-600 hover:underline text-xs truncate max-w-full"
                >
                  📄 View Uploaded Document
                </a>
              </div>
            ) : (
              <div className="text-center py-2">
                <UploadWidget
                  uwConfig={{
                    cloudName: "dvigd3hvc",
                    uploadPreset: "estatehub",
                    multiple: false,
                    maxImageFileSize: 10000000,
                    folder: "legal_documents",
                  }}
                  setState={setLegalDoc}
                />
                <p className="mt-2 text-[11px] text-navy-400">
                  JPG, PNG, or PDF up to 10MB
                </p>
              </div>
            )}
          </div>

          {/* Property Images Panel */}
          <div className="bg-surface-100 rounded-card p-6 border border-surface-200 flex flex-col items-center justify-start space-y-4">
            <div className="w-full flex items-center justify-between">
              <h3 className="font-heading text-base text-navy-900 font-bold">Property Photos</h3>
              {images.length > 0 && (
                <button
                  type="button"
                  onClick={() => setImages([])}
                  className="text-red-500 hover:text-red-700 text-xs font-semibold px-2 py-0.5 rounded hover:bg-red-50"
                >
                  Clear All
                </button>
              )}
            </div>
            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 w-full max-h-60 overflow-y-auto">
                {images.map((image, index) => (
                  <div key={`${image}-${index}`} className="relative rounded-btn overflow-hidden border border-surface-200 bg-white">
                    <img src={image} alt={`Property photo ${index + 1}`} className="w-full h-20 object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== index))}
                      aria-label={`Remove property photo ${index + 1}`}
                      title="Remove photo"
                      className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full text-xs font-bold flex items-center justify-center shadow hover:bg-red-600 transition-colors"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <UploadWidget
              uwConfig={{
                cloudName: "dvigd3hvc",
                uploadPreset: "estatehub",
                multiple: true,
                maxImageFileSize: 2000000,
                folder: "posts",
              }}
              setState={setImages}
              buttonLabel={images.length > 0 ? "Add / Change Photos" : "Upload"}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default NewPostPage;
