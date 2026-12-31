// Copyright (c) 2026 T3 Tools Inc. · MIT · licenses/T3Code.txt
// https://github.com/pingdotgg/t3code/blob/v0.1.18/packages/shared/src/searchRanking.ts
// Source converted from TypeScript to ESM with esbuild.
export const PATH_QUERY_PREFIX_PATTERN = /^(?:[@/]|\.{1,2}(?=\/|$))+/
const NON_ASCII = /[^\x00-\x7f]/
export function normalizeSearchText(value) {
  if (!NON_ASCII.test(value)) {
    return value.toLowerCase().replace(/\s+/g, ' ').trim()
  }
  return value
    .normalize('NFKD')
    .replace(/(?=\p{M})[\p{Diacritic}\p{Variation_Selector}\p{scx=Arabic}]/gu, '')
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/\s+/g, ' ')
    .trim()
}
export function normalizeSearchQuery(input, options) {
  const trimmed = input.trim()
  if (!trimmed) {
    return ''
  }
  return options?.trimLeadingPattern
    ? trimmed.replace(options.trimLeadingPattern, '').toLowerCase()
    : trimmed.toLowerCase()
}
function isSurrogatePairAt(value, index, unit) {
  return unit >= 55296 && unit <= 56319 && (value.charCodeAt(index + 1) & 64512) === 56320
}
function findLoneSurrogateIndex(value, start, target) {
  for (let index = start; index < value.length; index += 1) {
    const unit = value.charCodeAt(index)
    if (isSurrogatePairAt(value, index, unit)) index += 1
    else if (unit === target) return index
  }
  return -1
}
export function scoreSubsequenceMatch(value, query, options) {
  if (!query) return 0
  let queryIndex = 0
  let searchFrom = 0
  let firstMatchIndex = -1
  let previousMatchIndex = -1
  let gapPenalty = 0
  while (queryIndex < query.length) {
    if (value.length - searchFrom < query.length - queryIndex) return null
    const unit = query.charCodeAt(queryIndex)
    const isPair = isSurrogatePairAt(query, queryIndex, unit)
    const valueStep = isPair ? 2 : 1
    const valueIndex =
      !isPair && unit >= 55296 && unit <= 57343
        ? findLoneSurrogateIndex(value, searchFrom, unit)
        : value.indexOf(isPair ? query.slice(queryIndex, queryIndex + 2) : query[queryIndex], searchFrom)
    if (valueIndex === -1) return null
    if (firstMatchIndex === -1) {
      firstMatchIndex = valueIndex
    }
    if (previousMatchIndex !== -1) {
      gapPenalty += valueIndex - previousMatchIndex - 1
    }
    previousMatchIndex = valueIndex + valueStep - 1
    searchFrom = previousMatchIndex + 1
    queryIndex += valueStep
    if (queryIndex === query.length) {
      const spanPenalty = previousMatchIndex - firstMatchIndex + 1 - query.length
      if (options?.ignorePosition) {
        return gapPenalty * 3 + spanPenalty
      }
      const lengthPenalty2 = Math.min(64, value.length - query.length)
      return firstMatchIndex * 2 + gapPenalty * 3 + spanPenalty + lengthPenalty2
    }
  }
  return null
}
function lengthPenalty(value, query) {
  return Math.min(64, Math.max(0, value.length - query.length))
}
const DEFAULT_BOUNDARY_MARKERS = [' ', '-', '_', '/']
function findBoundaryMatchIndex(value, query, boundaryMarkers, firstMatchIndex) {
  if (boundaryMarkers.length === 0) return null
  for (
    let matchIndex = firstMatchIndex;
    matchIndex !== -1;
    matchIndex = value.indexOf(query, matchIndex + 1)
  ) {
    for (const marker of boundaryMarkers) {
      const start = matchIndex - marker.length
      if (start >= 0 && value.startsWith(marker, start)) return matchIndex
    }
  }
  return null
}
export function scoreQueryMatch(input) {
  const { value, query } = input
  const ignorePosition = input.ignorePosition === true
  const penalty = ignorePosition ? 0 : lengthPenalty(value, query)
  if (!value || !query) {
    return null
  }
  if (value === query) {
    return input.exactBase
  }
  if (input.prefixBase !== void 0 && value.startsWith(query)) {
    return input.prefixBase + penalty
  }
  const includesIndex =
    input.boundaryBase !== void 0 || input.includesBase !== void 0 ? value.indexOf(query) : -1
  if (input.boundaryBase !== void 0 && includesIndex !== -1) {
    const boundaryIndex = findBoundaryMatchIndex(
      value,
      query,
      input.boundaryMarkers ?? DEFAULT_BOUNDARY_MARKERS,
      includesIndex,
    )
    if (boundaryIndex !== null) {
      return input.boundaryBase + (ignorePosition ? 0 : boundaryIndex * 2) + penalty
    }
  }
  if (input.includesBase !== void 0 && includesIndex !== -1) {
    return input.includesBase + (ignorePosition ? 0 : includesIndex * 2) + penalty
  }
  if (input.fuzzyBase !== void 0) {
    const fuzzyScore = scoreSubsequenceMatch(value, query, { ignorePosition })
    if (fuzzyScore !== null) {
      return input.fuzzyBase + fuzzyScore
    }
  }
  return null
}
function compareRankedSearchResults(left, right) {
  const scoreDelta = left.score - right.score
  if (scoreDelta !== 0) return scoreDelta
  if (left.tieBreaker === right.tieBreaker) return 0
  return left.tieBreaker.localeCompare(right.tieBreaker)
}
function findInsertionIndex(rankedEntries, candidate, highBound = rankedEntries.length) {
  let low = 0
  let high = highBound
  while (low < high) {
    const middle = (low + high) >>> 1
    const current = rankedEntries[middle]
    if (!current) {
      break
    }
    if (compareRankedSearchResults(candidate, current) < 0) {
      high = middle
    } else {
      low = middle + 1
    }
  }
  return low
}
export function insertRankedSearchResult(rankedEntries, candidate, limit) {
  if (limit <= 0) {
    return
  }
  const length = rankedEntries.length
  const last = rankedEntries[limit - 1]
  if (last !== void 0) {
    if (compareRankedSearchResults(candidate, last) >= 0) {
      return
    }
    const insertionIndex2 = findInsertionIndex(rankedEntries, candidate, limit - 1)
    for (let index = length - 1; index > insertionIndex2; index -= 1) {
      rankedEntries[index] = rankedEntries[index - 1]
    }
    rankedEntries[insertionIndex2] = candidate
    return
  }
  if (length === 0 || compareRankedSearchResults(candidate, rankedEntries[length - 1]) >= 0) {
    rankedEntries.push(candidate)
    return
  }
  const insertionIndex = findInsertionIndex(rankedEntries, candidate, length - 1)
  rankedEntries.push(rankedEntries[length - 1])
  for (let index = length - 1; index > insertionIndex; index -= 1) {
    rankedEntries[index] = rankedEntries[index - 1]
  }
  rankedEntries[insertionIndex] = candidate
}
