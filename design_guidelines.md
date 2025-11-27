# Design Guidelines: Portfolio Showcase for Event Attendees

## Design Approach

**Reference-Based Approach** inspired by Behance, Dribbble, and modern creative portfolio platforms. The design prioritizes visual impact while maintaining excellent mobile usability for on-the-go event attendees.

## Core Design Elements

### Typography
- **Primary Font**: Inter or DM Sans (Google Fonts)
- **Display/Headers**: 2xl to 5xl (mobile: text-2xl, desktop: text-4xl to text-5xl)
- **Body Text**: base to lg with relaxed line-height (1.6-1.75)
- **Card Titles**: lg to xl, font-medium to semibold
- **Metadata/Tags**: sm to base, font-normal

### Layout System
**Tailwind Spacing Primitives**: 4, 6, 8, 12, 16, 24
- Mobile padding: p-4 to p-6
- Desktop sections: py-16 to py-24
- Card spacing: gap-6 (mobile) to gap-8 (desktop)
- Container: max-w-7xl with px-4 to px-8

### Grid System
**Mobile-First Portfolio Grid**:
- Mobile: Single column (grid-cols-1)
- Tablet: 2 columns (md:grid-cols-2)
- Desktop: 3 columns (lg:grid-cols-3)
- Optional masonry effect for varied image heights

## Component Library

### Navigation
**Sticky Header** with:
- Logo/Event branding (left)
- Search icon (right side, expands to search bar)
- Filter toggle button (hamburger-style)
- Height: h-16, backdrop-blur effect when scrolling

### Portfolio Cards (Touch-Optimized)
**Card Structure**:
- Aspect ratio: 4:3 or 3:4 for portfolio thumbnails
- Hover/tap reveals overlay with: project title, category tags, brief description
- Rounded corners: rounded-xl
- Shadow: subtle elevation (shadow-md to shadow-lg)
- Minimum touch target: 48px for all interactive elements

### Filter System
**Slide-out Filter Panel** (mobile) / **Sidebar** (desktop):
- Category chips/tags with active states
- Clear filters button
- Smooth slide-in animation (300ms)
- Overlay backdrop on mobile

### Case Study Pages
**Hero Section**:
- Full-width featured image (16:9 aspect ratio)
- Project title overlay with blurred background button/tag
- Height: 60vh mobile, 70vh desktop

**Content Layout**:
- Single column max-w-4xl for readability
- Project details grid: 2 columns on desktop (Client, Year, Role, etc.)
- Image gallery: Full-width images with spacing (space-y-8)
- Pull quotes: text-xl to text-2xl, italic, border-l-4 accent

### Image Gallery
**Swipe-Enabled Gallery**:
- Thumbnail strip below main image (hidden on mobile)
- Left/right arrow navigation
- Smooth transitions between images
- Lightbox mode for full-screen viewing

### Search Functionality
**Expandable Search Bar**:
- Expands from icon to full-width input (mobile)
- Instant filtering of portfolio items
- Recent searches/suggestions dropdown
- Clear input button (X icon)

## Images

### Hero Image
**No traditional hero section** - Instead, lead directly with portfolio grid for immediate value

### Portfolio Thumbnails
- High-quality project previews (1200x900px minimum)
- Optimized WebP format with fallbacks
- Lazy loading for performance
- Alt text describing project type

### Case Study Images
- Project screenshots, mockups, process images
- Before/after comparisons where applicable
- Behind-the-scenes photos for context
- Team collaboration images

## Interaction Patterns

### Mobile Gestures
- Swipe left/right for image galleries
- Pull-to-refresh for portfolio feed
- Tap to expand filter categories
- Long-press for quick actions (save, share)

### Loading States
- Skeleton screens for portfolio cards (avoid spinners)
- Progressive image loading (blur-up technique)
- Smooth transitions between filtered states

### Micro-Interactions
- Card lift on hover/tap (transform scale-105)
- Filter chip toggle animation
- Smooth scroll to top button (appears after 2 viewport scrolls)

## Accessibility
- Minimum 44px touch targets on mobile
- High contrast text on image overlays
- Keyboard navigation for all interactive elements
- Screen reader labels for icon-only buttons
- Skip-to-content link

## Performance Considerations
- Lazy load images below fold
- Virtualized scrolling for large portfolios (100+ items)
- Prefetch case study pages on card hover (desktop)
- Service worker for offline portfolio caching

**Design Tone**: Modern, clean, content-forward with sophisticated visual hierarchy that lets portfolio work shine while maintaining easy navigation for busy event attendees.