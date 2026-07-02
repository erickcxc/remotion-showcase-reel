import React from "react";
import { theme } from "../theme";

// Thin glass browser frame with traffic-light dots + a centered url pill.
export const BrowserChrome: React.FC<{
  url: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ url, children, style }) => {
  const dot = (c: string) => (
    <span style={{ width: 13, height: 13, borderRadius: "50%", background: c }} />
  );
  return (
    <div
      style={{
        borderRadius: 18,
        overflow: "hidden",
        border: theme.glassBorder,
        boxShadow: theme.glassShadow,
        background: theme.bg,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 9,
          padding: "12px 18px",
          background: "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        {dot("#ff5f57")}
        {dot("#febc2e")}
        {dot("#28c840")}
        <div
          style={{
            margin: "0 auto",
            transform: "translateX(-22px)",
            fontFamily: theme.fontMono,
            fontSize: 18,
            color: theme.faded,
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 999,
            padding: "5px 22px",
          }}
        >
          {url}
        </div>
      </div>
      <div style={{ position: "relative", lineHeight: 0 }}>{children}</div>
    </div>
  );
};
