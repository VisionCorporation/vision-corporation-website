import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  catchError,
  finalize,
  map,
  of,
  startWith,
  Subject,
  switchMap,
  tap,
} from 'rxjs';

import { Contentful } from '../../services/contentful/contentful';
import { SeoService } from '../../services/seo/seo';

@Component({
  selector: 'app-blog',
  imports: [RouterLink, DatePipe],
  templateUrl: './blog.html',
  styleUrl: './blog.css',
})
export class Blog {
  private readonly seoService = inject(SeoService);
  private readonly contentfulService = inject(Contentful);
  private readonly reloadPosts$ = new Subject<void>();
  protected readonly ALL = 'All';

  public readonly isLoading = signal(true);
  public readonly hasError = signal(false);
  public readonly searchTerm = signal('');
  public readonly activeCategory = signal(this.ALL);

  public readonly blogPosts = toSignal(
    this.reloadPosts$.pipe(
      startWith(undefined),

      tap(() => {
        this.isLoading.set(true);
        this.hasError.set(false);
      }),

      switchMap(() =>
        this.contentfulService.getAllPosts().pipe(
          map(response => response.items),

          catchError(() => {
            this.hasError.set(true);
            return of([]);
          }),

          finalize(() => {
            this.isLoading.set(false);
          }),
        ),
      ),
    ),
    {
      initialValue: []
    },
  );

  public readonly categories = computed<string[]>(() => {
    const posts = this.blogPosts();

    const categoryNames = posts
      .filter(post => !post.fields.isFeatured)
      .map(post => this.getCategoryName(post.fields.category))
      .filter((category): category is string => Boolean(category));

    return [
      this.ALL,
      ...new Set(categoryNames),
    ];
  });

  public readonly featuredPost = computed(() => {
    if (
      this.activeCategory() !== this.ALL ||
      this.searchTerm().trim()
    ) {
      return undefined;
    }

    return this.blogPosts().find(post => post.fields.isFeatured);
  });

  public readonly filteredPosts = computed(() => {
    const selectedCategory = this.activeCategory().toLowerCase();
    const search = this.searchTerm().trim().toLowerCase();

    return this.blogPosts()
      .filter(post => {
        const fields = post.fields;

        if (fields.isFeatured) {
          return false;
        }

        const categoryName =
          this.getCategoryName(fields.category) ?? '';

        const matchesCategory =
          selectedCategory === this.ALL.toLowerCase() ||
          categoryName.toLowerCase() === selectedCategory;

        const searchableContent = [
          fields.title,
          fields.excerpt ?? '',
          categoryName,
        ]
          .join(' ')
          .toLowerCase();

        const matchesSearch =
          !search || searchableContent.includes(search);

        return matchesCategory && matchesSearch;
      })
      .sort((first, second) => {
        const firstDate = first.fields.publishedDate
          ? new Date(first.fields.publishedDate).getTime()
          : 0;

        const secondDate = second.fields.publishedDate
          ? new Date(second.fields.publishedDate).getTime()
          : 0;

        return secondDate - firstDate;
      });
  });

  constructor() {
    this.seoService.updatePageSeo({
      title:
        'Blog - Vision Corporation | Websites, SEO and Digital Marketing Advice',
      description:
        'Practical advice on websites, SEO, digital marketing and building technology in Africa, written in plain language by the Vision Corporation team.',
      url: 'https://visioncorporation.africa/blog',
      image: 'https://visioncorporation.africa/assets/images/blog-og.jpeg',
    });
  }

  public retryPosts(): void {
    this.reloadPosts$.next();
  }

  public getCategoryName(category: unknown): string | undefined {
    if (
      !category ||
      typeof category !== 'object' ||
      !('fields' in category)
    ) {
      return undefined;
    }

    const fields = category.fields;

    if (
      !fields ||
      typeof fields !== 'object' ||
      !('name' in fields) ||
      typeof fields.name !== 'string'
    ) {
      return undefined;
    }

    return fields.name;
  }

  public getImageUrl(asset: unknown): string | null {
    if (
      !asset ||
      typeof asset !== 'object' ||
      !('fields' in asset)
    ) {
      return null;
    }

    const fields = asset.fields;

    if (
      !fields ||
      typeof fields !== 'object' ||
      !('file' in fields)
    ) {
      return null;
    }

    const file = fields.file;

    if (
      !file ||
      typeof file !== 'object' ||
      !('url' in file) ||
      typeof file.url !== 'string'
    ) {
      return null;
    }

    const url = file.url;

    return url.startsWith('//') ? `https:${url}` : url;
  }

  public getImageTitle(asset: unknown): string | undefined {
    if (
      !asset ||
      typeof asset !== 'object' ||
      !('fields' in asset)
    ) {
      return undefined;
    }

    const fields = asset.fields;

    if (
      !fields ||
      typeof fields !== 'object' ||
      !('title' in fields) ||
      typeof fields.title !== 'string'
    ) {
      return undefined;
    }

    return fields.title;
  }

  public getReadTime(content: unknown): number {
    const wordCount = this.countRichTextWords(content);

    return Math.max(1, Math.ceil(wordCount / 200));
  }

  private countRichTextWords(value: unknown): number {
    if (Array.isArray(value)) {
      return value.reduce(
        (total: number, item: unknown) =>
          total + this.countRichTextWords(item),
        0,
      );
    }

    if (!value || typeof value !== 'object') {
      return 0;
    }

    if (
      'value' in value &&
      typeof value.value === 'string'
    ) {
      return value.value.trim().split(/\s+/).filter(Boolean).length;
    }

    return Object.values(value).reduce(
      (total: number, item: unknown) =>
        total + this.countRichTextWords(item),
      0,
    );
  }

  public setActiveCategory(
    category: string,
    tabButton?: HTMLButtonElement,
    tabContainer?: HTMLDivElement,
  ): void {
    this.activeCategory.set(category);

    if (
      typeof window === 'undefined' ||
      window.innerWidth >= 768 ||
      !tabButton ||
      !tabContainer
    ) {
      return;
    }

    const containerRect = tabContainer.getBoundingClientRect();
    const buttonRect = tabButton.getBoundingClientRect();

    const scrollLeft =
      tabContainer.scrollLeft +
      buttonRect.left -
      containerRect.left -
      (containerRect.width - buttonRect.width) / 2;

    tabContainer.scrollTo({
      left: scrollLeft,
      behavior: window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches
        ? 'auto'
        : 'smooth',
    });
  }

  public onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchTerm.set(input.value);
  }

  public clearFilters(): void {
    this.activeCategory.set(this.ALL);
    this.searchTerm.set('');
  }
}