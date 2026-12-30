import type { ComponentProps } from "react";

/** 사이트의 버튼은 이것 하나다. 모양은 전역으로 읽는 button.css에 있어 `.am` 밖에서도 같다. */
export type AmButtonLook = {
  /** 기본은 흰 바탕 + 선. ghost는 테두리 없는 아이콘, link는 글자만. */
  variant?: "outline" | "primary" | "danger" | "danger-fill" | "ghost" | "link";
  size?: "md" | "sm" | "icon" | "lg";
  block?: boolean;
};

export function amButtonClass({ variant = "outline", size = "md", block = false }: AmButtonLook = {}) {
  return ["am-btn", variant !== "outline" && `am-btn-${variant}`, size !== "md" && `am-btn-${size}`, block && "am-btn-block"].filter(Boolean).join(" ");
}

export function AmButton({ variant, size, block, type = "button", className, ...props }: ComponentProps<"button"> & AmButtonLook) {
  return <button type={type} {...props} className={[amButtonClass({ variant, size, block }), className].filter(Boolean).join(" ")} />;
}
