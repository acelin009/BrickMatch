
import {
  useState,
  useRef,
  useEffect
} from "react";

import {
  UploadCloud,
  ImagePlus,
  Search,
  X,
  LoaderCircle,
  AlertCircle
} from "lucide-react";

import {
  searchByImage
} from "../services/api";


export default function ImageSearch({
  onResults
}) {

  const inputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");


  useEffect(() => {

    if (!file) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview(url);

    return () => {
      URL.revokeObjectURL(url);
    };

  }, [file]);


  const selectFile = (selectedFile) => {

    if (!selectedFile || loading) return;

    setError("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(selectedFile.type)) {

      setError(
        "Please select a JPG, PNG or WebP image."
      );

      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {

      setError(
        "Your image must be smaller than 10 MB."
      );

      return;
    }

    setFile(selectedFile);

    onResults([]);

  };


  const handleDrop = (event) => {

    event.preventDefault();

    setDragging(false);

    if (loading) return;

    selectFile(
      event.dataTransfer.files[0]
    );

  };


  const clearImage = () => {

    setFile(null);
    setError("");

    onResults([]);

    if (inputRef.current) {

      inputRef.current.value = "";

    }

  };


  const handleSearch = async () => {

    if (!file || loading) return;

    setLoading(true);
    setError("");

    try {

      const data = await searchByImage(file);

      onResults(data.results);

    } catch (error) {

      const detail =
        error.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Image search failed. Please try again."
      );

    } finally {

      setLoading(false);

    }

  };


  return (

    <section className="mt-6">

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={loading}
        onChange={event => {
          selectFile(event.target.files[0]);
          event.target.value = "";
        }}
      />


      {!file ? (

        <div
          onDragOver={event => {
            event.preventDefault();
            setDragging(true);
          }}

          onDragLeave={() => {
            setDragging(false);
          }}

          onDrop={handleDrop}

          className={`border-2 border-dashed
                      rounded-3xl p-12
                      text-center transition ${
            dragging
              ? "border-yellow-500 bg-yellow-50"
              : "border-gray-300 bg-white"
          }`}
        >

          <div className="w-20 h-20 mx-auto
                          rounded-full bg-yellow-100
                          flex items-center
                          justify-center">

            <UploadCloud
              size={38}
              className="text-yellow-700"
            />

          </div>

          <h2 className="text-2xl font-black mt-6">
            Drop your LEGO image here
          </h2>

          <p className="text-gray-500 mt-3">
            Find visually similar LEGO sets
            using artificial intelligence.
          </p>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2
                       bg-black text-white
                       rounded-xl px-6 py-3
                       font-semibold mt-6"
          >

            <ImagePlus size={20} />

            Browse files

          </button>

          <p className="text-xs text-gray-400 mt-4">
            JPG, PNG or WebP · Maximum 10 MB
          </p>

        </div>

      ) : (

        <div className="bg-white border
                        border-gray-200
                        rounded-3xl p-6">

          <div className="flex justify-between
                          items-center mb-5">

            <h2 className="text-xl font-bold">
              Your search image
            </h2>

            <button
              type="button"
              onClick={clearImage}
              disabled={loading}
              aria-label="Remove image"
              className="bg-gray-100
                         rounded-full p-3"
            >

              <X size={20} />

            </button>

          </div>

          <img
            src={preview}
            alt="Uploaded LEGO search"
            className="w-full h-72
                       object-contain rounded-xl"
          />

          <p className="text-sm text-gray-500
                        text-center mt-4">

            {file.name}

          </p>

          <button
            type="button"
            onClick={handleSearch}
            disabled={loading}
            className="w-full flex items-center
                       justify-center gap-3
                       bg-yellow-400 rounded-xl
                       px-6 py-4 font-bold mt-6"
          >

            {loading ? (

              <>

                <LoaderCircle
                  className="animate-spin"
                  size={22}
                />

                Analyzing your image...

              </>

            ) : (

              <>

                <Search size={22} />

                Find similar LEGO sets

              </>

            )}

          </button>

        </div>

      )}


      {error && (

        <div className="flex items-center gap-3
                        bg-red-50 border
                        border-red-200 text-red-700
                        rounded-xl p-4 mt-4">

          <AlertCircle size={20} />

          {error}

        </div>

      )}


      <p className="text-xs text-gray-500
                    text-center mt-5">

        Powered by OpenAI CLIP and FAISS
        visual similarity search.

      </p>

    </section>

  );
}
