// Contributors' pictures inside the tool (US-0201). Their address, /bilder/…, only answers when the text is
// public, so the tool fetches the file with the person's sign-in and shows that copy in its place. Everything
// inside a page shares the copies: each picture is fetched once, and is let go when the page closes.
import { type ReactNode, createContext, useContext, useEffect, useState } from 'react';
import { PictureAddress, type ShownPicture } from '../components/pictureAddress';
import { PICTURE_PATH, getPicture } from '../resources/editorialResource';
import { useTexts } from './texts';

function createCopies() {
  /** By the address in the text. Null when the file could not be fetched. */
  const copies = new Map<string, Promise<string | null>>();
  return {
    get(address: string): Promise<string | null> {
      let copy = copies.get(address);
      if (!copy) {
        copy = getPicture(address).then((file) =>
          file.ok ? URL.createObjectURL(file.data) : null,
        );
        copies.set(address, copy);
      }
      return copy;
    },
    release() {
      for (const copy of copies.values()) {
        void copy.then((url) => {
          if (url) URL.revokeObjectURL(url);
        });
      }
      copies.clear();
    },
  };
}

const Copies = createContext<ReturnType<typeof createCopies> | null>(null);

/** What is shown for an address in a text. Any other than a contributor's picture is shown as it is. */
function usePrivatePicture(stored: string): ShownPicture {
  const { text } = useTexts();
  const copies = useContext(Copies);
  const isPrivate = stored.startsWith(PICTURE_PATH);
  const [copy, setCopy] = useState<{ of: string; url: string | null } | null>(null);

  useEffect(() => {
    if (!isPrivate || !copies) return;
    let active = true;
    void copies.get(stored).then((url) => {
      if (active) setCopy({ of: stored, url });
    });
    return () => {
      active = false;
    };
  }, [copies, isPrivate, stored]);

  if (!isPrivate) return { src: stored };
  if (copy?.of !== stored) return {};
  return copy.url ? { src: copy.url } : { message: text('image.notFetched') };
}

/** Lets every picture inside be a contributor's own, also in the preview. */
export function PrivatePictures({ children }: { children: ReactNode }) {
  const [copies] = useState(createCopies);
  useEffect(() => () => copies.release(), [copies]);
  return (
    <Copies value={copies}>
      <PictureAddress value={usePrivatePicture}>{children}</PictureAddress>
    </Copies>
  );
}

/** A picture as it is, without Torgny's treatment. Its description stays when it cannot be fetched. */
export function ToolPicture({
  src,
  alt,
  className,
  testId,
}: {
  src: string;
  alt: string;
  className: string;
  testId?: string;
}) {
  const shown = useContext(PictureAddress)(src);
  if (shown.message) {
    return (
      <p className="m-0 bg-surface-muted p-3 text-base font-semibold" data-testid={testId}>
        {shown.message} {alt}
      </p>
    );
  }
  return <img src={shown.src} alt={alt} className={className} data-testid={testId} />;
}
