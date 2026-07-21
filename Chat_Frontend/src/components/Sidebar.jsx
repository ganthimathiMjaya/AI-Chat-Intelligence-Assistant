import React, { useRef } from "react";
import FileUploader from "devextreme-react/file-uploader";

export default function Sidebar({ apiUp, docs, onFilesSelected }) {
  const uploaderRef = useRef(null);

  const handleValueChanged = (e) => {
    if (e.value && e.value.length) {
      onFilesSelected(e.value);
      if (uploaderRef.current) {
        uploaderRef.current.instance().reset();
      }
    }
  };

  return (
    <aside className="sidebar">

      <div className="brand-mark">Chat with your docs</div>

      <div className="api-status">
        <span className={`dot ${apiUp === null ? "" : apiUp ? "up" : "down"}`} />
        <span>
          {apiUp === null ? "checking backend…" : apiUp ? "backend connected" : "backend unreachable"}
        </span>
      </div>

      <div>
        <div className="section-label">Add documents</div>
        <div className="uploader-wrap">
          <FileUploader
            ref={uploaderRef}
            selectButtonText="Choose files"
            labelText="Drop files here or click to upload"
            accept=".pdf,.txt,.md"
            multiple={true}
            uploadMode="useForm"
            onValueChanged={handleValueChanged}
          />
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div className="section-label">Uploaded Files</div>
        <div className="shelf">
          {docs.length === 0 && (
            <div className="empty-shelf">
              Nothing uploaded yet. Add a document to start asking questions about it.
            </div>
          )}
          {docs.map((doc, i) => (
            <div
              key={`${doc.name}-${i}`}
              className={`doc-item ${doc.status === "pending" ? "pending" : ""} ${doc.status === "error" ? "error" : ""
                }`}
            >
              <div className="doc-icon">{doc.status === "error" ? "!" : "≡"}</div>
              <div style={{ minWidth: 0 }}>
                <div className="doc-name">{doc.name}</div>
                <div className="doc-chunks">
                  {doc.status === "pending" && "embedding…"}
                  {doc.status === "ready" && `${doc.chunks ?? ""} chunks`}
                  {doc.status === "error" && "failed to index"}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sidebar-foot">v1.0 · local backend · React + DevExtreme</div>
    </aside>
  );
}
