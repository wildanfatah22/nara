import React, { useState } from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

interface RemoteImageProps {
  uri: string | null | undefined;
  style: StyleProp<ImageStyle>;
  /** Shown when there is no URL or the image fails to load. */
  fallback: React.ReactNode;
  accessibilityLabel?: string;
}

/** An image from remote content that falls back to the bundled design when it is missing or broken. */
export function RemoteImage({ uri, style, fallback, accessibilityLabel }: RemoteImageProps) {
  // Remembering which URL failed lets a new URL from the Console get a fresh try.
  const [failedUri, setFailedUri] = useState<string | null>(null);

  if (!uri || failedUri === uri) return <>{fallback}</>;
  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode="contain"
      onError={() => setFailedUri(uri)}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
