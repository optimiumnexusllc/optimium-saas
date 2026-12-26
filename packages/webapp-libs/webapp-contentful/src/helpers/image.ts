import { Asset } from '@optimium/webapp-api-client';
import { mergeDeepRight } from 'ramda';

import { ContentfulPlain } from '../types';

export enum ImageFormat {
  JPG = 'jpg',
  PNG = 'png',
  WEBP = 'webp',
}

export enum ResizingBehavior {
  PAD = 'pad',
  FILL = 'fill',
  SCALE = 'scale',
  CROP = 'crop',
  THUMB = 'thumb',
}

interface ImageOptions {
  format?: ImageFormat;
  size?: {
    width?: number;
    height?: number;
  };
  quality?: number;
  resizingBehavior?: ResizingBehavior;
}

const defaultOptions: ImageOptions = {
  format: ImageFormat.PNG,
  quality: 90,
};

const parseOptions = (overrides: ImageOptions) => {
  const options = mergeDeepRight(defaultOptions, overrides);
  const formatAdditionalOptions = options.format === ImageFormat.JPG ? { fl: 'progressive' } : {};
  const parameters = {
    ...formatAdditionalOptions,
    fit: options.resizingBehavior,
    fm: options.format,
    h: options.size?.height,
    q: options.quality,
    w: options.size?.width,
  };
  const query = new URLSearchParams();
  Object.entries(parameters).forEach(([name, value]) => {
    if (value !== undefined) query.set(name, String(value));
  });
  return query.toString();
};

const imageUrl = (image: ContentfulPlain<Asset> | null | undefined, options: ImageOptions = {}) => {
  if (!image?.url) {
    return null;
  }
  return (image?.url ?? '') + '?' + parseOptions(options);
};

export const imageProps = (image: ContentfulPlain<Asset> | null | undefined, options: ImageOptions = {}) => ({
  alt: image?.title ?? image?.description ?? '',
  src: imageUrl(image, options),
});
