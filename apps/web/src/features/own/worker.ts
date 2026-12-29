import {
  coloursPicture,
  type Kind,
  type Picture,
  seePicture,
  type Vision,
} from '@see-through/sight';

export interface Job {
  picture: Picture;
  look: { vision: Vision; perDegree: number } | { kind: Kind };
}

addEventListener('message', ({ data: { picture, look } }: MessageEvent<Job>) => {
  const seen =
    'kind' in look
      ? coloursPicture(picture, look.kind)
      : seePicture(picture, look.vision, look.perDegree);
  postMessage(seen);
});
