import React from 'react';

type Props = {
  videoRef: React.RefObject<HTMLVideoElement>;
  className?: string;
  style?: React.CSSProperties;
  muted?: boolean;
  playsInline?: boolean;
};

export function CameraView({ videoRef, className = '', muted = true, playsInline = true, style }: Props) {
  return (
    <video
      ref={videoRef}
      autoPlay
      muted={muted}
      playsInline={playsInline}
      className={className}
      style={style}
    />
  );
}

export default CameraView;
