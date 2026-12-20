import { useRef, useState, DragEvent, ChangeEvent } from 'react'

interface Props {
  onFile: (file: File) => void
}

export default function UploadZone({ onFile }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function handleDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith('image/')) onFile(file)
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''   // allow picking the same file again after an error
    if (file) onFile(file)
  }

  return (
    <div
      className={`upload-zone rounded-xl p-16 flex flex-col items-center gap-4 select-none
        ${dragging ? 'bg-charcoal/5 border-charcoal' : ''}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleChange}
      />

      {/* Chair SVG icon */}
      <svg width="52" height="52" viewBox="0 0 52 52" fill="none" className="opacity-25">
        <rect x="13" y="6"  width="26" height="17" rx="2" stroke="#1A1A1A" strokeWidth="1.5"/>
        <rect x="13" y="23" width="26" height="7"  rx="1" stroke="#1A1A1A" strokeWidth="1.5"/>
        <line x1="16" y1="30" x2="14" y2="46" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="36" y1="30" x2="38" y2="46" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="13" y1="30" x2="11" y2="46" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="39" y1="30" x2="41" y2="46" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="11" y1="46" x2="41" y2="46" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>

      <div className="text-center">
        <p className="font-mono text-sm text-muted mb-1">
          {dragging ? 'Release to submit your chair' : 'Drop your chair here'}
        </p>
        <p className="font-mono text-xs text-muted opacity-50">or tap to choose a photo</p>
      </div>

      <p className="font-mono text-xs text-muted opacity-30">JPG · PNG · WEBP</p>
    </div>
  )
}
