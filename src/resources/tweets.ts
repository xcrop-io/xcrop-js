import type { HttpClient } from '../http.js';
import type {
  Tweet,
  PaginationParams,
  PaginatedResponse,
  ApiResponse,
  CreateTweetParams,
  ReplyTweetParams,
  QuoteTweetParams,
  WriteResult,
  InteractionCheckResult,
  User,
  ConversationParams,
  TweetQuotesParams,
  BookmarkResult,
  PinResult,
} from '../types.js';

const DEFAULT_MAX_PAGES = 100;

export class TweetsResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Get a single tweet by ID.
   */
  async get(tweetId: string): Promise<ApiResponse<Tweet>> {
    return this.http.request<Tweet>({
      method: 'GET',
      path: `/tweets/${encodeURIComponent(tweetId)}`,
    });
  }

  /**
   * Get the conversation thread for a tweet. `sort` is `latest` (default),
   * `relevance` or `likes`. `meta.thread_context` holds the tweets above a
   * mid-thread tweet (oldest first, not billed) and `meta.sort` the order used.
   */
  async conversation(
    tweetId: string,
    params: ConversationParams = {}
  ): Promise<PaginatedResponse<Tweet>> {
    return this.http.request({
      method: 'GET',
      path: `/tweets/${encodeURIComponent(tweetId)}/conversation`,
      query: {
        count: params.count,
        cursor: params.cursor,
        sort: params.sort,
        since: params.since,
        until: params.until,
      },
    });
  }

  /**
   * Get quote tweets of a tweet. `include_replies: false` leaves replies out.
   */
  async quotes(
    tweetId: string,
    params: TweetQuotesParams = {}
  ): Promise<PaginatedResponse<Tweet>> {
    return this.http.request({
      method: 'GET',
      path: `/tweets/${encodeURIComponent(tweetId)}/quotes`,
      query: {
        count: params.count,
        cursor: params.cursor,
        since: params.since,
        until: params.until,
        include_replies: params.include_replies,
      },
    });
  }

  /**
   * Get the users who reposted a tweet. Billed per user returned.
   */
  async retweeters(
    tweetId: string,
    params: PaginationParams = {}
  ): Promise<PaginatedResponse<User>> {
    return this.http.request({
      method: 'GET',
      path: `/tweets/${encodeURIComponent(tweetId)}/retweeters`,
      query: { count: params.count, cursor: params.cursor },
    });
  }

  /**
   * Batch lookup multiple tweets by ID (max 100).
   */
  async batch(tweetIds: string[]): Promise<ApiResponse<Tweet[]>> {
    return this.http.request<Tweet[]>({
      method: 'POST',
      path: '/tweets/batch',
      body: { tweet_ids: tweetIds },
    });
  }

  // ─── Write Operations ────────────────────────────────────────

  /**
   * Create a new tweet. Requires a connected X account.
   *
   * `media_ids` come from `media.upload()`. `community_id` posts into a
   * community the account has joined: a STRING of digits (a number is
   * rejected), and the text is limited to 280 characters.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async create(params: CreateTweetParams): Promise<ApiResponse<WriteResult>> {
    const body: Record<string, unknown> = { text: params.text };
    if (params.media_ids !== undefined) body.media_ids = params.media_ids;
    if (params.community_id !== undefined) {
      if (typeof params.community_id !== 'string') {
        throw new Error('community_id must be a string of digits (ids exceed 2^53)');
      }
      body.community_id = params.community_id;
    }
    return this.http.request<WriteResult>({
      method: 'POST',
      path: '/tweets/create',
      body,
    });
  }

  /**
   * Reply to a tweet. Requires a connected X account.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async reply(params: ReplyTweetParams): Promise<ApiResponse<WriteResult>> {
    return this.http.request<WriteResult>({
      method: 'POST',
      path: '/tweets/reply',
      body: { tweet_id: params.tweet_id, text: params.text },
    });
  }

  /**
   * Quote a tweet. Requires a connected X account.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async quote(params: QuoteTweetParams): Promise<ApiResponse<WriteResult>> {
    return this.http.request<WriteResult>({
      method: 'POST',
      path: '/tweets/quote',
      body: { tweet_id: params.tweet_id, text: params.text },
    });
  }

  /**
   * Delete a tweet. Requires a connected X account.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async delete(tweetId: string): Promise<ApiResponse<{ success: boolean }>> {
    return this.http.request<{ success: boolean }>({
      method: 'DELETE',
      path: `/tweets/${encodeURIComponent(tweetId)}`,
    });
  }

  // ─── Actions ──────────────────────────────────────────────────

  /**
   * Like a tweet. Requires a connected X account.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async like(tweetId: string): Promise<ApiResponse<{ success: boolean }>> {
    return this.http.request<{ success: boolean }>({
      method: 'POST',
      path: `/tweets/${encodeURIComponent(tweetId)}/like`,
    });
  }

  /**
   * Unlike a tweet. Requires a connected X account.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async unlike(tweetId: string): Promise<ApiResponse<{ success: boolean }>> {
    return this.http.request<{ success: boolean }>({
      method: 'DELETE',
      path: `/tweets/${encodeURIComponent(tweetId)}/like`,
    });
  }

  /**
   * Retweet a tweet. Requires a connected X account.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async retweet(tweetId: string): Promise<ApiResponse<{ success: boolean }>> {
    return this.http.request<{ success: boolean }>({
      method: 'POST',
      path: `/tweets/${encodeURIComponent(tweetId)}/retweet`,
    });
  }

  /**
   * Unretweet a tweet. Requires a connected X account.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async unretweet(tweetId: string): Promise<ApiResponse<{ success: boolean }>> {
    return this.http.request<{ success: boolean }>({
      method: 'DELETE',
      path: `/tweets/${encodeURIComponent(tweetId)}/retweet`,
    });
  }

  /**
   * Bookmark a tweet. Requires a connected X account and a paid plan
   * (100 credits). `already` is true when it was already bookmarked.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async bookmark(tweetId: string): Promise<ApiResponse<BookmarkResult>> {
    return this.http.request<BookmarkResult>({
      method: 'POST',
      path: `/tweets/${encodeURIComponent(tweetId)}/bookmark`,
    });
  }

  /**
   * Remove a bookmark. Requires a connected X account.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async unbookmark(tweetId: string): Promise<ApiResponse<BookmarkResult>> {
    return this.http.request<BookmarkResult>({
      method: 'DELETE',
      path: `/tweets/${encodeURIComponent(tweetId)}/bookmark`,
    });
  }

  /**
   * Pin one of the connected account's own tweets to its profile. Another
   * account's tweet throws `XCropError` 400 `X_REFUSED`.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async pin(tweetId: string): Promise<ApiResponse<PinResult>> {
    return this.http.request<PinResult>({
      method: 'POST',
      path: `/tweets/${encodeURIComponent(tweetId)}/pin`,
    });
  }

  /**
   * Unpin a tweet from the connected account's profile.
   *
   * @deprecated The XCROP Write API is currently unavailable; the server answers 404.
   */
  async unpin(tweetId: string): Promise<ApiResponse<PinResult>> {
    return this.http.request<PinResult>({
      method: 'DELETE',
      path: `/tweets/${encodeURIComponent(tweetId)}/pin`,
    });
  }

  // ─── Interaction Checks ───────────────────────────────────────

  /**
   * Check if a user retweeted a tweet. Reads the account's newest reposts: suited to
   * "verify right after the user clicked"; see `scanned.reposts_more` for older posts.
   */
  async checkRetweet(
    tweetId: string,
    username: string
  ): Promise<ApiResponse<InteractionCheckResult>> {
    return this.interactionCheck(tweetId, 'check-retweet', 'retweeted', { username });
  }

  /**
   * Check if a user replied to a tweet. `min_tags` (0-20) also requires that many @mentions.
   */
  async checkReply(
    tweetId: string,
    username: string,
    params: { min_tags?: number } = {}
  ): Promise<ApiResponse<InteractionCheckResult>> {
    return this.interactionCheck(tweetId, 'check-reply', 'replied', { username, min_tags: params.min_tags });
  }

  /**
   * Check if a user quoted a tweet. `min_tags` (0-20) also requires that many @mentions.
   */
  async checkQuote(
    tweetId: string,
    username: string,
    params: { min_tags?: number } = {}
  ): Promise<ApiResponse<InteractionCheckResult>> {
    return this.interactionCheck(tweetId, 'check-quote', 'quoted', { username, min_tags: params.min_tags });
  }

  // The API names the answer per check (retweeted / replied / quoted); `found` is the one
  // name that works for all three. Up to 1.2.0 `found` was typed but never set.
  private async interactionCheck(
    tweetId: string,
    route: string,
    field: 'retweeted' | 'replied' | 'quoted',
    query: Record<string, string | number | undefined>
  ): Promise<ApiResponse<InteractionCheckResult>> {
    const res = await this.http.request<InteractionCheckResult>({
      method: 'GET',
      path: `/tweets/${encodeURIComponent(tweetId)}/${route}`,
      query,
    });
    if (res.data && typeof res.data === 'object') res.data.found = res.data[field] === true;
    return res;
  }
}

// ─── Pagination Helpers ──────────────────────────────────────────

type TweetPaginatedMethod<T, P extends PaginationParams = PaginationParams> = (
  id: string,
  params: P
) => Promise<PaginatedResponse<T>>;

/**
 * Async generator that auto-paginates a tweet-based paginated endpoint.
 * @param maxPages Safety limit to prevent infinite loops (default 100).
 */
export async function* paginateTweet<T, P extends PaginationParams = PaginationParams>(
  method: TweetPaginatedMethod<T, P>,
  id: string,
  params: P = {} as P,
  maxPages: number = DEFAULT_MAX_PAGES
): AsyncGenerator<T, void, undefined> {
  let cursor: string | undefined = params.cursor;
  let hasNext = true;
  let page = 0;

  while (hasNext && page < maxPages) {
    const response = await method(id, { ...params, cursor });
    const items = response.data;

    for (const item of items) {
      yield item;
    }

    cursor = response.meta.next_cursor ?? response.meta.cursor;
    hasNext = !!(response.meta.has_next_page ?? response.meta.has_next) && !!cursor;
    page++;
  }
}
