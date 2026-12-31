import { EntryFieldTypes, EntrySkeletonType } from 'contentful';

export interface BlogCategorySkeleton extends EntrySkeletonType {
    contentTypeId: 'vcBlogCategory';
    fields: {
        name: EntryFieldTypes.Symbol;
        slug?: EntryFieldTypes.Symbol;
        description?: EntryFieldTypes.Text;
    };
}

export interface BlogAuthorSkeleton extends EntrySkeletonType {
    contentTypeId: 'vcBlogAuthor';
    fields: {
        name: EntryFieldTypes.Symbol;
        bio?: EntryFieldTypes.Text;
        profileImage?: EntryFieldTypes.AssetLink;
    };
}

export interface BlogPostSkeleton extends EntrySkeletonType {
    contentTypeId: 'vcBlogPost';
    fields: {
        title: EntryFieldTypes.Symbol;
        slug: EntryFieldTypes.Symbol;
        featuredImage: EntryFieldTypes.AssetLink;
        isFeatured: EntryFieldTypes.Boolean;
        publishedDate: EntryFieldTypes.Date;
        excerpt: EntryFieldTypes.Text;
        content: EntryFieldTypes.RichText;
        seoTitle?: EntryFieldTypes.Symbol;
        seoDescription?: EntryFieldTypes.Text;
        category: EntryFieldTypes.EntryLink<BlogCategorySkeleton>;
        author: EntryFieldTypes.EntryLink<BlogAuthorSkeleton>;
    };
}