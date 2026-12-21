import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  UserProfile: a
    .model({
      email: a.string().required(),
      name: a.string().required(),
      phone: a.string(),
      role: a.enum(['reader', 'author', 'admin']),
      authorRequestedAt: a.datetime(),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.group('admin'),
      allow.authenticated().to(['read']),
    ]),

  Story: a
    .model({
      title: a.string().required(),
      slug: a.string().required(),
      excerpt: a.string().required(),
      body: a.string().required(),
      category: a.string().required(),
      coverImage: a.string(),
      readTimeMinutes: a.integer().default(5),
      plannedChapters: a.integer().default(1),
      status: a.enum(['draft', 'published']),
      views: a.integer().default(0),
      likesCount: a.integer().default(0),
      commentsCount: a.integer().default(0),
      authorId: a.string().required(),
      authorName: a.string().required(),
      publishedAt: a.datetime(),
    })
    .secondaryIndexes((index) => [
      index('slug'),
      index('category'),
      index('authorId'),
    ])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.authenticated().to(['read']),
      allow.owner(),
      allow.group('admin'),
    ]),

  Comment: a
    .model({
      storyId: a.id().required(),
      storyTitle: a.string(),
      storySlug: a.string(),
      userId: a.string().required(),
      authorName: a.string().required(),
      body: a.string().required(),
      status: a.enum(['visible', 'hidden']),
    })
    .secondaryIndexes((index) => [index('storyId')])
    .authorization((allow) => [
      allow.publicApiKey().to(['read']),
      allow.authenticated().to(['read', 'create']),
      allow.owner(),
      allow.group('admin'),
    ]),

  StoryLike: a
    .model({
      storyId: a.id().required(),
      userId: a.string().required(),
    })
    .secondaryIndexes((index) => [index('storyId'), index('userId')])
    .authorization((allow) => [
      allow.owner(),
      allow.authenticated().to(['read', 'create', 'delete']),
    ]),

  SavedStory: a
    .model({
      storyId: a.id().required(),
      storyTitle: a.string().required(),
      storySlug: a.string().required(),
      storyExcerpt: a.string(),
      storyCategory: a.string(),
      storyCoverImage: a.string(),
      readTimeMinutes: a.integer(),
      authorName: a.string(),
      userId: a.string().required(),
    })
    .secondaryIndexes((index) => [index('userId')])
    .authorization((allow) => [allow.owner()]),

  ContactMessage: a
    .model({
      name: a.string().required(),
      email: a.string().required(),
      message: a.string().required(),
      isRead: a.boolean().default(false),
      adminReply: a.string(),
    })
    .authorization((allow) => [
      allow.publicApiKey().to(['create']),
      allow.authenticated().to(['create']),
      allow.group('admin'),
    ]),

  ChatThread: a
    .model({
      participantIds: a.string().array().required(),
      participantAName: a.string().required(),
      participantBName: a.string().required(),
      topic: a.string().required(),
      lastMessage: a.string(),
      lastMessageAt: a.datetime(),
      unreadCount: a.integer().default(0),
    })
    .authorization((allow) => [
      allow.ownersDefinedIn('participantIds'),
      allow.group('admin'),
    ]),

  ChatMessage: a
    .model({
      threadId: a.id().required(),
      participantIds: a.string().array().required(),
      senderId: a.string().required(),
      senderName: a.string().required(),
      senderRole: a.enum(['reader', 'author', 'admin']),
      body: a.string().required(),
    })
    .secondaryIndexes((index) => [index('threadId')])
    .authorization((allow) => [
      allow.ownersDefinedIn('participantIds'),
      allow.group('admin'),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'apiKey',
    apiKeyAuthorizationMode: {
      expiresInDays: 365,
    },
  },
});
