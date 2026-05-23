import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'

interface UploadZoneProps {
  onFileSelected: (file: File, preview: string) => void
}

export default function UploadZone({ onFileSelected }: UploadZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false)

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return
    const preview = URL.createObjectURL(file)
    onFileSelected(file, preview)
  }, [onFileSelected])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.heic'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    onDragEnter: () => setIsDragOver(true),
    onDragLeave: () => setIsDragOver(false),
  })

  return (
    <div
      {...getRootProps()}
      className={`upload-zone cursor-pointer rounded-lg p-12 md:p-20 text-center transition-all duration-300 ${
        isDragActive ? 'drag-over' : ''
      }`}
    >
      <input {...getInputProps()} />

      {/* Chair icon — hand-drawn style */}
      <div className="flex justify-center mb-6">
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"
          className="opacity-40">
          <rect x="16" y="8" width="32" height="20" rx="2" stroke="#1A1A1A" strokeWidth="1.5" fill="none"/>
          <rect x="16" y="28" width="32" height="8" rx="1" stroke="#1A1A1A" strokeWidth="1.5" fill="none"/>
          <line x1="20" y1="36" x2="18" y2="56" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="44" y1="36" x2="46" y2="56" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="16" y1="36" x2="14" y2="56" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="48" y1="36" x2="50" y2="56" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="14" y1="56" x2="50" y2="56" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </div>

      <p className="font-mono text-sm text-muted mb-2 tracking-wide">
        {isDragActive ? 'Release to analyze' : 'Drop your chair here'}
      </p>
      <p className="font-mono text-xs text-muted opacity-60">
        or click to select a photo
      </p>
      <p className="font-mono text-xs text-muted opacity-40 mt-4">
        JPG, PNG, WEBP — max 10MB
      </p>
    </div>
  )
}
