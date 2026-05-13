export function formatDuration(ticks) {
  if (!ticks) return ''

  const totalSeconds = Math.floor(ticks / 10000000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

export function formatDate(dateString) {
  if (!dateString) return ''

  const date = new Date(dateString)
  return date.getFullYear()
}

export function formatRating(rating) {
  if (!rating) return 'N/A'
  return rating.toFixed(1)
}
