declare module 'imagetracerjs' {
  export interface ImageTracerColor {
    r: number;
    g: number;
    b: number;
    a: number;
  }

  export interface ImageTracerSegment {
    type: 'L' | 'Q';
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    x3?: number;
    y3?: number;
  }

  export interface ImageTracerPath {
    segments: ImageTracerSegment[];
    boundingbox: [number, number, number, number];
    holechildren: number[];
    isholepath: boolean;
  }

  export interface ImageTracerTraceData {
    layers: ImageTracerPath[][];
    palette: ImageTracerColor[];
    width: number;
    height: number;
  }

  export interface ImageTracerOptions {
    ltres?: number;
    qtres?: number;
    pathomit?: number;
    rightangleenhance?: boolean;
    colorsampling?: number;
    numberofcolors?: number;
    mincolorratio?: number;
    colorquantcycles?: number;
    layering?: number;
    blurradius?: number;
    blurdelta?: number;
    pal?: ImageTracerColor[];
  }

  export interface ImageTracerImageData {
    width: number;
    height: number;
    data: Uint8ClampedArray;
  }

  export interface ImageTracerInstance {
    imagedataToTracedata(
      imgd: ImageTracerImageData,
      options?: ImageTracerOptions,
    ): ImageTracerTraceData;
  }

  const ImageTracer: ImageTracerInstance;
  export default ImageTracer;
}
