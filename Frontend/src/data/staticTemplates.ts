import { Template } from '../types';

// Static template configurations that work without backend uploads
// These ensure the photobooth is always functional even when no templates are uploaded
export const staticTemplates: Template[] = [
  {
    id: 'static-full-frame',
    name: 'Full Frame',
    layout: 'full-frame',
    status: 'ready',
    config_json: {
      canvas: { w: 1280, h: 720, dpi: 300 },
      placeholders: [
        {
          id: 'main-photo',
          x: 0,
          y: 0,
          w: 1,
          h: 1,
        }
      ],
      meta: {
        author: 'system',
        version: 1,
        placeholderCount: 1,
        description: 'Single full-frame photo layout'
      }
    },
    thumbnail: null,
    thumb_url: null,
    thumbnail_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'static-4-square',
    name: '4-Square Grid',
    layout: '4-square',
    status: 'ready',
    config_json: {
      canvas: { w: 1280, h: 720, dpi: 300 },
      placeholders: [
        {
          id: 'photo-1',
          x: 0.025,
          y: 0.05,
          w: 0.45,
          h: 0.4,
        },
        {
          id: 'photo-2',
          x: 0.525,
          y: 0.05,
          w: 0.45,
          h: 0.4,
        },
        {
          id: 'photo-3',
          x: 0.025,
          y: 0.55,
          w: 0.45,
          h: 0.4,
        },
        {
          id: 'photo-4',
          x: 0.525,
          y: 0.55,
          w: 0.45,
          h: 0.4,
        }
      ],
      meta: {
        author: 'system',
        version: 1,
        placeholderCount: 4,
        description: '2x2 grid layout for four photos'
      }
    },
    thumbnail: null,
    thumb_url: null,
    thumbnail_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'static-6-square',
    name: '6-Square Grid',
    layout: '6-square',
    status: 'ready',
    config_json: {
      canvas: { w: 1280, h: 720, dpi: 300 },
      placeholders: [
        {
          id: 'photo-1',
          x: 0.017,
          y: 0.05,
          w: 0.3,
          h: 0.4,
        },
        {
          id: 'photo-2',
          x: 0.35,
          y: 0.05,
          w: 0.3,
          h: 0.4,
        },
        {
          id: 'photo-3',
          x: 0.683,
          y: 0.05,
          w: 0.3,
          h: 0.4,
        },
        {
          id: 'photo-4',
          x: 0.017,
          y: 0.55,
          w: 0.3,
          h: 0.4,
        },
        {
          id: 'photo-5',
          x: 0.35,
          y: 0.55,
          w: 0.3,
          h: 0.4,
        },
        {
          id: 'photo-6',
          x: 0.683,
          y: 0.55,
          w: 0.3,
          h: 0.4,
        }
      ],
      meta: {
        author: 'system',
        version: 1,
        placeholderCount: 6,
        description: '2x3 grid layout for six photos'
      }
    },
    thumbnail: null,
    thumb_url: null,
    thumbnail_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'static-photo-strip',
    name: 'Photo Strip',
    layout: 'photo-strip',
    status: 'ready',
    config_json: {
      canvas: { w: 480, h: 1800, dpi: 300 }, // Tall and narrow for photo strip
      placeholders: [
        {
          id: 'photo-1',
          x: 0.05,
          y: 0.02,
          w: 0.9,
          h: 0.22,
        },
        {
          id: 'photo-2',
          x: 0.05,
          y: 0.26,
          w: 0.9,
          h: 0.22,
        },
        {
          id: 'photo-3',
          x: 0.05,
          y: 0.50,
          w: 0.9,
          h: 0.22,
        },
        {
          id: 'photo-4',
          x: 0.05,
          y: 0.74,
          w: 0.9,
          h: 0.22,
        }
      ],
      meta: {
        author: 'system',
        version: 1,
        placeholderCount: 4,
        description: 'Vertical photo strip layout'
      }
    },
    thumbnail: null,
    thumb_url: null,
    thumbnail_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'static-2x8',
    name: '2x8 Strip',
    layout: '2x8',
    status: 'ready',
    config_json: {
      canvas: { w: 1440, h: 480, dpi: 300 }, // Wide and short
      placeholders: [
        {
          id: 'photo-1',
          x: 0.01,
          y: 0.05,
          w: 0.12,
          h: 0.9,
        },
        {
          id: 'photo-2',
          x: 0.14,
          y: 0.05,
          w: 0.12,
          h: 0.9,
        },
        {
          id: 'photo-3',
          x: 0.27,
          y: 0.05,
          w: 0.12,
          h: 0.9,
        },
        {
          id: 'photo-4',
          x: 0.40,
          y: 0.05,
          w: 0.12,
          h: 0.9,
        },
        {
          id: 'photo-5',
          x: 0.53,
          y: 0.05,
          w: 0.12,
          h: 0.9,
        },
        {
          id: 'photo-6',
          x: 0.66,
          y: 0.05,
          w: 0.12,
          h: 0.9,
        },
        {
          id: 'photo-7',
          x: 0.79,
          y: 0.05,
          w: 0.12,
          h: 0.9,
        },
        {
          id: 'photo-8',
          x: 0.92,
          y: 0.05,
          w: 0.12,
          h: 0.9,
        }
      ],
      meta: {
        author: 'system',
        version: 1,
        placeholderCount: 8,
        description: 'Horizontal 2x8 strip layout'
      }
    },
    thumbnail: null,
    thumb_url: null,
    thumbnail_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'static-3x6',
    name: '3x6 Layout',
    layout: '3x6',
    status: 'ready',
    config_json: {
      canvas: { w: 1800, h: 1200, dpi: 300 }, // 3:2 aspect ratio
      placeholders: [
        {
          id: 'photo-1',
          x: 0.02,
          y: 0.03,
          w: 0.31,
          h: 0.3,
        },
        {
          id: 'photo-2',
          x: 0.345,
          y: 0.03,
          w: 0.31,
          h: 0.3,
        },
        {
          id: 'photo-3',
          x: 0.67,
          y: 0.03,
          w: 0.31,
          h: 0.3,
        },
        {
          id: 'photo-4',
          x: 0.02,
          y: 0.35,
          w: 0.31,
          h: 0.3,
        },
        {
          id: 'photo-5',
          x: 0.345,
          y: 0.35,
          w: 0.31,
          h: 0.3,
        },
        {
          id: 'photo-6',
          x: 0.67,
          y: 0.35,
          w: 0.31,
          h: 0.3,
        }
      ],
      meta: {
        author: 'system',
        version: 1,
        placeholderCount: 6,
        description: '2x3 layout for six photos'
      }
    },
    thumbnail: null,
    thumb_url: null,
    thumbnail_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
];

// Function to get static template by layout
export function getStaticTemplateByLayout(layout: string): Template | undefined {
  return staticTemplates.find(template => template.layout === layout);
}

// Function to get all available layouts
export function getAvailableLayouts(): string[] {
  return staticTemplates.map(template => template.layout!);
}

export default staticTemplates;