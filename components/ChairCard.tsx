'use client'

import { Heart, Bookmark } from 'lucide-react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface Chair {
  id: number
  name: string
  maker: string
  image: string
  likesCount: number
}

export default function ChairCard({ chair }: { chair: Chair }) {
  const { data: session } = useSession()

  return (
    <div className="group relative rounded-3xl bg-white/5 overflow-hidden transition-all hover:bg-white/[0.08]">
      <Link href={`/chairs/${chair.id}`}>
        <div className="aspect-square overflow-hidden">
          <img 
            src={chair.image} 
            alt={chair.name} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
          />
        </div>
      </Link>
      <div className="p-5">
        <h3 className="font-bold text-lg truncate">{chair.name}</h3>
        <p className="text-sm text-[#aeb3ae] truncate">{chair.maker}</p>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-[#aeb3ae]">
            <Heart className="size-3.5 fill-current" />
            <span>{chair.likesCount}</span>
          </div>
          <div className="flex gap-2">
            <button className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors">
              <Heart className="size-4" />
            </button>
            <button className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors">
              <Bookmark className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
