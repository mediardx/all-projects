/** Local product photos have a 320px WebP companion generated at build preparation time. */
export function productImageSources(src: string, sizes: string) {
  const local = /^\/products\/([a-f0-9]{24})\.webp$/i.exec(src)
  const resolve = (path: string) => import.meta.env.BASE_URL + path.slice(1)
  const url = src.startsWith('/') ? resolve(src) : src
  return local
    ? { src: url, srcSet: resolve('/products/thumbs/' + local[1] + '.webp') + ' 320w, ' + url + ' 600w', sizes }
    : { src: url }
}
