import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import UploadWidget from './UploadWidget';

describe('UploadWidget', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    delete window.cloudinary;
  });

  it('opens each independent widget on first click and replaces vs appends according to multiple', async () => {
    const callbacks = [];
    const openSpies = [];

    window.cloudinary = {
      createUploadWidget: vi.fn((config, cb) => {
        const idx = callbacks.length;
        callbacks.push({ config, cb });
        const spy = vi.fn();
        openSpies.push(spy);
        return {
          open: spy,
          destroy: vi.fn(),
        };
      }),
    };

    const setPhotos = vi.fn();
    const setLegalDoc = vi.fn();

    await act(async () => {
      root.render(
        <div>
          <UploadWidget
            uwConfig={{ multiple: false, folder: 'legal_documents' }}
            setState={setLegalDoc}
            buttonLabel="Upload Legal"
          />
          <UploadWidget
            uwConfig={{ multiple: true, folder: 'posts' }}
            setState={setPhotos}
            buttonLabel="Upload Photos"
          />
        </div>
      );
    });

    const buttons = container.querySelectorAll('button');
    expect(buttons.length).toBe(2);

    // Upload Property Photos FIRST
    await act(async () => {
      buttons[1].click();
    });
    expect(openSpies[0]).toHaveBeenCalledTimes(1);
    expect(callbacks[0].config.folder).toBe('posts');

    // Simulate property photo upload success
    callbacks[0].cb(null, { event: 'success', info: { secure_url: 'https://cdn/photo1.jpg' } });
    const updaterPhotos = setPhotos.mock.calls[0][0];
    expect(updaterPhotos(['https://cdn/existing.jpg'])).toEqual([
      'https://cdn/existing.jpg',
      'https://cdn/photo1.jpg',
    ]);

    // Upload Legal Document SECOND — must still open on first click
    await act(async () => {
      buttons[0].click();
    });
    expect(openSpies[1]).toHaveBeenCalledTimes(1);
    expect(callbacks[1].config.folder).toBe('legal_documents');

    // Simulate legal doc upload with multiple: false — must replace instead of append
    callbacks[1].cb(null, { event: 'success', info: { secure_url: 'https://cdn/doc2.pdf' } });
    const updaterDoc = setLegalDoc.mock.calls[0][0];
    expect(updaterDoc(['https://cdn/old-doc.pdf'])).toEqual(['https://cdn/doc2.pdf']);
  });
});
