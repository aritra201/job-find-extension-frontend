import { useId, useState } from "react";
import { RESUME_FILE_ACCEPT } from "../constants/resume.js";

export function FileInput({
  accept = RESUME_FILE_ACCEPT,
  required = false,
  onFileChange,
  chooseLabel = "Choose file",
  emptyLabel = "No file chosen",
}) {
  const inputId = useId();
  const [chosenName, setChosenName] = useState("");

  function handleChange(event) {
    const selected = event.target.files?.[0] || null;
    setChosenName(selected?.name || "");
    onFileChange?.(selected, event);
  }

  return (
    <div className="file-input-wrap">
      <span className="file-input-chip">{chooseLabel}</span>
      <span
        className={`file-input-name${chosenName ? " file-input-name--chosen" : ""}`}
        title={chosenName || emptyLabel}
      >
        {chosenName || emptyLabel}
      </span>
      <input
        accept={accept}
        className="file-input-overlay"
        id={inputId}
        onChange={handleChange}
        required={required}
        type="file"
      />
    </div>
  );
}