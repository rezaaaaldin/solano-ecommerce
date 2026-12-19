/**
 * Simplified Indonesia Archipelago GeoJSON FeatureCollection
 * Provides an instant crisp vector silhouette of Nusantara inside Leaflet
 * alongside online monochrome CartoDB map tiles (and graceful offline fallback).
 */
export const INDONESIA_ARCHIPELAGO_GEOJSON: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Sumatera" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [95.3, 5.55], [96.9, 5.2], [98.7, 3.8], [99.8, 3.1], [100.7, 2.2],
          [101.9, 1.4], [102.9, 0.8], [103.6, -0.3], [104.3, -1.2], [105.0, -2.4],
          [105.8, -3.5], [105.9, -4.7], [105.7, -5.85], [104.6, -5.8], [103.8, -5.1],
          [102.3, -3.8], [101.2, -2.7], [100.2, -1.0], [99.1, 0.5], [98.1, 1.8],
          [96.8, 3.3], [95.4, 4.7], [95.3, 5.55],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Bangka" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [105.4, -1.6], [106.2, -1.5], [106.8, -2.5], [106.4, -3.1], [105.7, -2.6], [105.4, -1.6],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Jawa" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [105.3, -6.7], [105.9, -6.0], [106.8, -6.1], [107.8, -6.25], [108.6, -6.6],
          [109.7, -6.85], [110.5, -6.9], [111.5, -6.65], [112.7, -7.15], [113.9, -7.75],
          [114.45, -8.15], [114.3, -8.7], [113.3, -8.4], [112.0, -8.3], [110.4, -8.0],
          [108.9, -7.75], [107.5, -7.45], [106.4, -7.1], [105.3, -6.7],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Madura" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [112.7, -7.0], [113.9, -6.9], [114.1, -7.15], [112.8, -7.2], [112.7, -7.0],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Bali" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [114.45, -8.15], [115.2, -8.1], [115.7, -8.45], [115.2, -8.85], [114.7, -8.45], [114.45, -8.15],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Lombok" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [115.9, -8.35], [116.6, -8.25], [116.65, -8.85], [116.0, -8.9], [115.9, -8.35],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Sumbawa" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [116.75, -8.45], [118.1, -8.2], [119.1, -8.4], [118.9, -8.95], [117.1, -9.0], [116.75, -8.45],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Flores" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [119.8, -8.5], [121.6, -8.45], [122.9, -8.25], [122.8, -8.65], [121.2, -8.9], [119.9, -8.85], [119.8, -8.5],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Sumba" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [119.0, -9.55], [120.3, -9.4], [120.8, -10.1], [119.7, -10.15], [119.0, -9.55],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Timor Barat" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [123.5, -10.2], [124.8, -9.3], [125.1, -9.5], [124.4, -10.1], [123.6, -10.4], [123.5, -10.2],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Kalimantan" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [108.9, 1.9], [110.2, 1.4], [111.5, 1.1], [113.5, 1.3], [115.2, 2.3],
          [116.8, 4.1], [117.9, 4.1], [118.4, 2.6], [118.9, 1.1], [117.6, 0.2],
          [117.4, -0.9], [116.5, -1.7], [116.2, -3.5], [114.6, -3.9], [113.2, -3.3],
          [111.6, -3.4], [110.3, -2.9], [109.9, -1.5], [109.0, -0.1], [108.9, 1.9],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Sulawesi" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [119.1, -5.5], [120.4, -5.5], [120.4, -4.0], [121.0, -3.0], [121.7, -4.6],
          [122.7, -4.4], [122.6, -3.4], [121.8, -2.2], [122.9, -1.0], [121.6, -0.6],
          [120.2, -1.2], [120.8, 0.4], [123.3, 0.9], [125.2, 1.6], [124.9, 1.1],
          [123.5, 0.3], [121.1, 0.9], [119.8, 0.6], [119.4, -1.2], [118.8, -2.8],
          [119.4, -3.8], [119.1, -5.5],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Halmahera" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [127.5, 1.9], [128.4, 1.6], [128.7, 0.7], [128.0, 0.2], [128.6, -0.8],
          [127.8, -0.9], [127.4, 0.5], [127.5, 1.9],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Seram" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [127.9, -3.0], [130.6, -3.1], [130.8, -3.8], [128.1, -3.5], [127.9, -3.0],
        ]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Papua" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [130.8, -1.3], [132.5, -0.5], [134.2, -1.1], [134.5, -2.5], [136.4, -2.6],
          [138.6, -1.7], [140.9, -2.6], [140.9, -8.9], [139.0, -8.3], [137.8, -5.6],
          [135.4, -4.6], [133.5, -3.8], [132.2, -2.7], [130.8, -1.3],
        ]],
      },
    },
  ],
};
