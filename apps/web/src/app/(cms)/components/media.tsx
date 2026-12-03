import type { Image } from '@sushiswap/graph-client/strapi'
import { classNames } from '@sushiswap/ui'
import NextImage from 'next/image'
import type { FC } from 'react'
import { getOptimizedMedia, isMediaVideo } from '../lib/media'

interface MediaProps {
  quality?: number
  height?: number
  width?: number
  layout?: 'fill' | 'responsive'
  objectFit?: 'cover' | 'contain'
  className?: string
  image: Image
}

export const Media: FC<MediaProps> = ({
  quality = 100,
  width,
  height,
  image,
  className,
  layout = 'fill',
  objectFit = 'cover',
}) => {
  if (!image.url) {
    return <></>
  }

  if (isMediaVideo(image.provider_metadata)) {
    return (
      <video
        autoPlay
        className={classNames(className, '!my-0')}
        loop
        {...(width && { width })}
        {...(height && { height })}
        style={{ objectFit: 'cover', height }}
      >
        <source
          src={getOptimizedMedia({
            metadata: image.provider_metadata,
          })}
        />
      </video>
    )
  }

  const { width: _width, height: _height, alternativeText } = image
  const fill = layout === 'fill'

  return (
    <NextImage
      unoptimized
      className={className}
      fill={fill}
      height={fill ? undefined : height || _height || 400}
      width={fill ? undefined : width || _width || 640}
      style={
        fill ? { objectFit } : { objectFit, width: '100%', height: 'auto' }
      }
      src={getOptimizedMedia({
        metadata: image.provider_metadata,
        width,
        height,
        imageQuality: quality,
      })}
      alt={alternativeText || ''}
    />
  )
}
