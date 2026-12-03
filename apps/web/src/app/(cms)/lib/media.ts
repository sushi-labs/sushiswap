import { Cloudinary, Transformation } from '@cloudinary/url-gen'
import { edit } from '@cloudinary/url-gen/actions/animated'
import { ifCondition } from '@cloudinary/url-gen/actions/conditional'
import { quality } from '@cloudinary/url-gen/actions/delivery'
import { fill, scale } from '@cloudinary/url-gen/actions/resize'
import { toAnimated } from '@cloudinary/url-gen/actions/transcode'
import { auto } from '@cloudinary/url-gen/qualifiers/quality'

type Metadata =
  | {
      public_id?: string
      resource_type?: string
    }
  | undefined

export const cld = new Cloudinary({
  cloud: {
    cloudName: 'sushi-cdn',
  },
})

export function isMediaVideo(metadata: Metadata) {
  return metadata?.resource_type === 'video'
}

export function getOptimizedMedia({
  metadata,
  width,
  height,
  asImage = false,
  imageQuality,
}: {
  metadata: Metadata
  width?: number | null
  height?: number | null
  asImage?: boolean
  imageQuality?: number
}) {
  if (!metadata?.public_id) return ''

  if (isMediaVideo(metadata) && asImage) {
    return cld
      .video(metadata.public_id)
      .resize(scale().height(240))
      .animated(edit().loop())
      .transcode(toAnimated().sampling(40))
      .animated(edit().delay(200))
      .format('gif')
      .delivery(quality(auto()))
      .toURL()
  }

  if (isMediaVideo(metadata)) {
    return cld
      .video(metadata.public_id)
      .format('webm')
      .conditional(
        ifCondition(
          'height > 1280',
          new Transformation().resize(fill().height('1280')),
        ),
      )
      .delivery(quality(auto()))
      .toURL()
  }

  const image = cld.image(metadata.public_id).format('webp')
  if (height && width) {
    image.resize(fill().width(width).height(height))
  } else if (height) {
    image.resize(fill().height(height))
  } else if (width) {
    image.resize(fill().width(width))
  } else {
    image.conditional(
      ifCondition(
        'height > 1280',
        new Transformation().resize(fill().height('1280')),
      ),
    )
  }

  return image.delivery(quality(imageQuality ?? auto())).toURL()
}
