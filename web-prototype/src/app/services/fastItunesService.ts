interface iTunesSearchResult {
  results: iTunesTrack[];
}

interface iTunesTrack {
  trackId: number;
  artistName: string;
  trackName: string;
  artworkUrl100: string;
}

class FastItunesService {
  private readonly baseURL = 'https://itunes.apple.com/search';
  private coverCache = new Map<string, string>();
  private pendingRequests = new Map<string, Promise<string>>();
  
  /**
   * Fast search for album cover - optimized for speed
   */
  async getAlbumCover(artist: string, track: string): Promise<string> {
    const cacheKey = `${artist.toLowerCase()}-${track.toLowerCase()}`;
    
    // Check cache first
    if (this.coverCache.has(cacheKey)) {
      return this.coverCache.get(cacheKey)!;
    }

    // React effects can ask for the same cover more than once before the first
    // request settles. Reuse that request instead of hitting iTunes repeatedly.
    const pendingRequest = this.pendingRequests.get(cacheKey);
    if (pendingRequest) {
      return pendingRequest;
    }

    const request = (async () => {
      try {
        const cleanArtist = this.cleanTerm(artist);
        const cleanTrack = this.cleanTerm(track);
        const searchQuery = encodeURIComponent(`${cleanArtist} ${cleanTrack}`);
        const url = `${this.baseURL}?term=${searchQuery}&media=music&entity=song&limit=3&country=US`;
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 7000);

        try {
          const response = await fetch(url, { signal: controller.signal });

          if (response.ok) {
            const data: iTunesSearchResult = await response.json();
            const result = data.results?.find(item => item.artworkUrl100);

            if (result) {
              const artwork = result.artworkUrl100.replace('100x100bb', '600x600bb');
              this.coverCache.set(cacheKey, artwork);
              return artwork;
            }
          }
        } finally {
          window.clearTimeout(timeout);
        }
      } catch {
        // Network access can be unavailable in embedded previews. Falling back
        // is expected here, so do not emit a noisy console error.
      }

      const fallback = this.createFallbackCover(artist, track);
      this.coverCache.set(cacheKey, fallback);
      return fallback;
    })();

    this.pendingRequests.set(cacheKey, request);

    try {
      return await request;
    } finally {
      this.pendingRequests.delete(cacheKey);
    }
  }

  private createFallbackCover(artist: string, track: string): string {
    const hash = this.hash(`${artist}-${track}`);
    const hue = hash % 360;
    const secondHue = (hue + 58) % 360;
    const initials = artist
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(word => word[0].toUpperCase())
      .join('');

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
        <defs>
          <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="hsl(${hue} 58% 34%)"/>
            <stop offset="1" stop-color="hsl(${secondHue} 70% 12%)"/>
          </linearGradient>
          <filter id="noise">
            <feTurbulence baseFrequency=".7" numOctaves="3" seed="${hash % 20}"/>
            <feBlend in="SourceGraphic" mode="soft-light"/>
          </filter>
        </defs>
        <rect width="600" height="600" fill="url(#cover)"/>
        <circle cx="470" cy="120" r="230" fill="none" stroke="white" stroke-opacity=".12" stroke-width="2"/>
        <circle cx="470" cy="120" r="155" fill="none" stroke="white" stroke-opacity=".08" stroke-width="2"/>
        <rect width="600" height="600" filter="url(#noise)" opacity=".16"/>
        <text x="48" y="505" fill="white" font-family="Arial, sans-serif" font-size="112" font-weight="700">${initials}</text>
        <text x="52" y="552" fill="white" fill-opacity=".72" font-family="Arial, sans-serif" font-size="20" letter-spacing="4">${this.escapeXml(track).toUpperCase().slice(0, 30)}</text>
      </svg>
    `;

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  private hash(value: string): number {
    let hash = 0;
    for (let index = 0; index < value.length; index++) {
      hash = ((hash << 5) - hash + value.charCodeAt(index)) | 0;
    }
    return Math.abs(hash);
  }

  private escapeXml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
  
  /**
   * Batch load multiple covers with controlled concurrency
   */
  async loadCoversBatch(requests: Array<{artist: string, track: string}>, maxConcurrent: number = 3): Promise<Map<string, string>> {
    const results = new Map<string, string>();
    
    // Process in batches to avoid overwhelming the API
    for (let i = 0; i < requests.length; i += maxConcurrent) {
      const batch = requests.slice(i, i + maxConcurrent);
      
      const promises = batch.map(async (req) => {
        const cover = await this.getAlbumCover(req.artist, req.track);
        if (cover) {
          const key = `${req.artist.toLowerCase()}-${req.track.toLowerCase()}`;
          results.set(key, cover);
        }
      });
      
      await Promise.all(promises);
      
      // Small delay between batches to be respectful
      if (i + maxConcurrent < requests.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    return results;
  }
  
  /**
   * Clean search terms for better API results
   */
  private cleanTerm(term: string): string {
    return term
      .toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove special characters
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim();
  }
  
  /**
   * Clear cache
   */
  clearCache(): void {
    this.coverCache.clear();
    this.pendingRequests.clear();
  }
  
  /**
   * Get cache size
   */
  getCacheSize(): number {
    return this.coverCache.size;
  }
}

export const fastItunesService = new FastItunesService();
