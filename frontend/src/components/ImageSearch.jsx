
import {
  useState,
  useRef,
  useEffect
} from "react";

import {
  Camera,
  UploadCloud,
  X,
  Search,
  AlertCircle
} from "lucide-react";

import { BrickIcon } from "./BrickIcons";
import BrickLoader from "./BrickLoader";

import { searchByImage } from "../services/api";


export default function ImageSearch({ onResults }) {

  const inputRef = useRef(null);
  const mounted = useRef(false);
  const busy = useRef(false);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);


  useEffect(() => {

    mounted.current = true;

    return () => {
      mounted.current = false;
    };

  }, []);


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


  const selectFile = selectedFile => {

    if (!selectedFile || busy.current) return;

    setError("");
    setCompleted(false);

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(selectedFile.type)) {

      setError("Please select a JPG, PNG or WebP image.");
      return;

    }

    if (selectedFile.size > 10 * 1024 * 1024) {

      setError("Maximum image size is 10 MB.");
      return;

    }

    setFile(selectedFile);
    onResults([]);

  };


  const clearImage = () => {

    if (busy.current) return;

    setFile(null);
    setError("");
    setCompleted(false);

    onResults([]);

    if (inputRef.current) {
      inputRef.current.value = "";
    }

  };


  const handleSearch = async () => {

    if (!file || busy.current) return;

    busy.current = true;

    setLoading(true);
    setError("");
    setCompleted(false);

    onResults([]);

    try {

      const data = await searchByImage(file);

      if (!mounted.current) return;

      onResults(data.results ?? []);
      setCompleted(true);

      if (!data.results?.length) {
        setError("No matching indexed LEGO sets were found.");
      }

    } catch (err) {

      if (!mounted.current) return;

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Image search failed. Please try again."
      );

    } finally {

      busy.current = false;

      if (mounted.current) {
        setLoading(false);
      }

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
          onDragLeave={() => setDragging(false)}
          onDrop={event => {

            event.preventDefault();
            setDragging(false);

            selectFile(event.dataTransfer.files[0]);

          }}
          className={`border-2 border-dashed rounded-md text-center p-10 sm:p-16 brick-pattern ${
            dragging
              ? "border-[#006DB7] bg-[#E5F3FF]"
              : "border-gray-300 bg-[#FFF5CC]"
          }`}
        >

          <div className="flex justify-center gap-2">

            <BrickIcon
              size={65}
              color="#D01012"
            />

            <BrickIcon
              size={65}
              color="#006DB7"
            />

            <BrickIcon
              size={65}
              color="#00852B"
            />

          </div>

          <h2 className="text-3xl font-bold mt-6">

            A picture is worth a thousand bricks.

          </h2>

          <p className="text-gray-700 mt-4 max-w-xl mx-auto">

            Upload a photograph of a LEGO set,
            and our AI will discover visually
            similar builds for you.

          </p>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="lego-button mt-8"
          >

            <UploadCloud size={22} />

            Upload your image

          </button>

          <p className="text-xs text-gray-600 mt-5">

            Drag and drop or browse files.
            JPG, PNG or WebP · Maximum 10 MB.

          </p>

        </div>

      ) : (

        <div className="border border-gray-200 rounded-md overflow-hidden">

          <div className="bg-[#FFCF00] p-5 flex items-center justify-between">

            <div className="flex items-center gap-3">

              <Camera size={24} />

              <h2 className="font-bold text-xl">

                Your search image

              </h2>

            </div>

            <button
              type="button"
              onClick={clearImage}
              disabled={loading}
              aria-label="Remove image"
              className="bg-white rounded-full p-2"
            >

              <X size={22} />

            </button>

          </div>

          <div className="p-6">

            <img
              src={preview}
              alt="Uploaded LEGO search image"
              className="w-full h-72 object-contain"
            />

            <p className="text-center text-sm text-gray-500 mt-4">

              {file.name}

            </p>

            {loading ? (

              <BrickLoader message="Analyzing your LEGO image..." />

            ) : (

              <div className="flex flex-wrap justify-center gap-4 mt-6">

                <button
                  type="button"
                  onClick={handleSearch}
                  className="lego-button"
                >

                  <Search size={20} />

                  {completed
                    ? "Search again"
                    : "Find similar LEGO sets"}

                </button>

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="lego-button lego-button-blue"
                >

                  Change image

                </button>

              </div>

            )}

          </div>

        </div>

      )}


      {error && (

        <div
          role="alert"
          className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 p-4 mt-5 rounded-md"
        >

          <AlertCircle size={20} />

          {error}

        </div>

      )}


      <div className="bg-[#E5F3FF] border-l-4 border-[#006DB7] p-5 mt-6">

        <h3 className="font-bold text-[#006DB7]">

          How visual search works

        </h3>

        <p className="text-sm text-gray-700 mt-2">

          OpenAI CLIP converts your image into
          a numerical representation. FAISS
          compares it with indexed LEGO sets
          to find the closest visual matches.

        </p>

      </div>

    </section>

  );

}
