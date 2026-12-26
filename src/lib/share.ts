import { notify } from '@/library/notices'
import { m } from '@/paraglide/messages.js'
import { saveFile } from './files'

export const canShare = () =>
  typeof navigator !== 'undefined' && 'share' in navigator

/** The system's share sheet, or the clipboard where there is none. */
export async function share({ text, url }: { text: string; url: string }) {
  try {
    if (canShare()) await navigator.share({ text, url })
    else {
      await navigator.clipboard.writeText(`${text}\n${url}`.trim())
      notify(m.copied())
    }
  } catch {
    // Closing the share sheet is not an error.
  }
}

export async function shareFile(file: File) {
  if (!navigator.canShare?.({ files: [file] })) {
    return saveFile(file, file.name)
  }
  try {
    await navigator.share({ files: [file] })
  } catch {
    // Closing the share sheet is not an error.
  }
}
