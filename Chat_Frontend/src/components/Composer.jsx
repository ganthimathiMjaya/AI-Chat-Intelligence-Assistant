import React, { useState } from "react";
import TextArea from "devextreme-react/text-area";
import Button from "devextreme-react/button";

export default function Composer({ onSend, disabled }) {
  const [value, setValue] = useState("");

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e) => {
    const native = e.event;
    if (native && native.key === "Enter" && !native.shiftKey) {
      native.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="composer">
      <div className="composer-inner">
        <TextArea
          value={value}
          onValueChanged={(e) => setValue(e.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask something about your documents…"
          autoResizeEnabled={true}
          maxHeight={120}
          width="100%"
          stylingMode="filled"
          disabled={disabled}
        />
        <Button
          className="send-btn"
          icon="arrowright"
          type="default"
          stylingMode="contained"
          disabled={disabled || !value.trim()}
          onClick={handleSend}
        />
      </div>
    </div>
  );
}
