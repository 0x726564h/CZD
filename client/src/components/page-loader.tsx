import { memo } from "react";

interface PageLoaderProps {
  variant?: "fullscreen" | "inline" | "overlay";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const PageLoader = memo(function PageLoader({
  variant = "fullscreen",
  size = "md",
  className = "",
}: PageLoaderProps) {
  const sizeClasses = {
    sm: "w-5 h-5 border",
    md: "w-8 h-8 border-2",
    lg: "w-12 h-12 border-2",
  };

  const spinnerClasses = `${sizeClasses[size]} border-primary border-t-transparent rounded-full animate-spin`;

  if (variant === "inline") {
    return (
      <div className={`flex items-center justify-center p-4 ${className}`} data-testid="loader-inline">
        <div className={spinnerClasses} />
      </div>
    );
  }

  if (variant === "overlay") {
    return (
      <div 
        className={`absolute inset-0 bg-black/50 flex items-center justify-center z-50 ${className}`}
        data-testid="loader-overlay"
      >
        <div className={spinnerClasses} />
      </div>
    );
  }

  return (
    <div 
      className={`min-h-screen bg-background flex items-center justify-center ${className}`}
      data-testid="loader-fullscreen"
    >
      <div className={spinnerClasses} />
    </div>
  );
});
