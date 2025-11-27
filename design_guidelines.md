# Design Guidelines: SAVI Agricultural IoT Management Platform

## Design Approach

**Design System Approach** based on Material Design with agricultural IoT customization. Prioritizes data visualization, real-time monitoring, and role-based dashboards while maintaining a clean, nature-inspired aesthetic suitable for both field technicians and office administrators.

## Core Design Elements

### Typography
- **Primary Font**: Roboto or Inter (Google Fonts)
- **Display/Headers**: 2xl to 4xl (dashboard titles, section headers)
- **Data Labels**: sm to base, font-medium (sensor readings, metrics)
- **Body Text**: base with line-height 1.6
- **Status Text**: xs to sm, uppercase tracking-wide (robot states, alerts)

### Layout System
**Tailwind Spacing Primitives**: 2, 4, 6, 8, 12, 16
- Dashboard cards: p-4 to p-6
- Section spacing: py-8 to py-12
- Grid gaps: gap-4 (mobile) to gap-6 (desktop)
- Container: max-w-7xl with responsive padding

### Color Applications
- **Primary Green (#4CAF50)**: CTAs, success states, active sensors
- **Dark Green (#2F6B3F)**: Navigation, headers, primary text
- **Yellow (#FFC93C)**: Robot active status, warnings, highlights
- **Red (#D62828)**: Alerts, errors, critical thresholds
- **Light Gray (#F4F4F4)**: Backgrounds, card containers
- **Dark Neutral (#1B1B1B)**: Text, data values

## Component Library

### Navigation
**Top Navigation Bar**:
- Logo with leaf/greenhouse icon (left)
- Role-based menu items (Dashboard, Sensors, Robots, Products, Forum, Maintenance)
- Notification bell with badge counter
- User profile dropdown with role indicator
- Height: h-16, sticky positioning

**Mobile Navigation**:
- Hamburger menu transforming to full-screen overlay
- Bottom navigation bar for primary sections (Dashboard, Monitoring, Products, Profile)
- Swipe gestures for drawer navigation

### Dashboard Layout
**Grid Structure**:
- Mobile: Single column (grid-cols-1)
- Tablet: 2 columns (md:grid-cols-2)
- Desktop: 3-4 columns (lg:grid-cols-3 xl:grid-cols-4)

**Metric Cards**:
- Large value display (text-3xl to text-4xl)
- Label and unit (text-sm)
- Trend indicator (arrow icon + percentage)
- Sparkline graph (last 24 hours)
- Rounded corners: rounded-lg, shadow-md

### Sensor Monitoring
**Real-Time Sensor Cards**:
- Icon representation (thermometer, droplet, sun for temp/moisture/light)
- Current reading with unit (text-2xl, font-bold)
- Min/max range indicators
- Status badge (Optimal/Warning/Critical)
- Last updated timestamp
- Threshold adjustment sliders (admin roles only)

**Sensor Grid Layout**:
- 2 columns mobile, 3-4 desktop
- Color-coded borders based on status
- Tap to expand detailed history graph

### Robot Status Dashboard
**Robot Cards**:
- Robot name/ID header
- Large status indicator (Active/Idle/Charging/Maintenance)
- Battery level with visual bar
- Current task description
- Location in greenhouse (zone identifier)
- Quick action buttons (Stop, Resume, Configure)

**Robot Map View**:
- Greenhouse floor plan SVG overlay
- Robot position markers with status colors
- Zone boundaries and labels
- Tap robot marker for details panel

### Data Visualization
**Chart Components**:
- Line charts for sensor trends (Chart.js or Recharts)
- Bar charts for daily/weekly production
- Donut charts for resource consumption
- Real-time updating (every 30-60 seconds)
- Responsive scaling, touch-friendly tooltips

### E-Commerce Section
**Product Cards**:
- Product image (square aspect ratio, 1:1)
- Harvest date badge
- Weight/quantity available
- Price per unit
- Add to cart button
- Organic/certification badges

**Product Grid**:
- 2 columns mobile, 3-4 desktop
- Filter sidebar (category, price, availability)
- Sort options (newest, price, quantity)

### Discussion Forum
**Thread List**:
- Avatar + username + role badge
- Thread title and preview (2 lines max)
- Category tag, reply count, last activity timestamp
- Pin icon for important threads
- Mobile: swipe actions for quick reply/save

**Thread Detail**:
- Original post with full content
- Nested replies with indentation
- Rich text editor for responses (text formatting, image upload)
- Reaction buttons (helpful, solved, like)

### Maintenance Management
**Maintenance Table** (desktop):
- Equipment name, last service date, next due, status
- Filter by equipment type, urgency
- Quick action buttons (Schedule, Complete, View History)

**Maintenance Cards** (mobile):
- Stacked card layout
- Swipe to mark complete
- Color-coded priority borders

## Images

### Hero Image
**Landing Page Hero** (public-facing):
- Full-width image: Modern greenhouse interior with plants and sensors (16:9 aspect ratio, height: 60vh mobile, 70vh desktop)
- Overlay with blurred background container for headline and CTA
- Headline: "Intelligent Agriculture, Automated Growth"
- Dual CTAs: "Start Monitoring" (primary) + "View Demo" (secondary with outline style)

### Dashboard Images
- No hero images in authenticated dashboard views
- Product photos in e-commerce section (square, 600x600px minimum, WebP format)
- User avatars in forum (48px circular)
- Greenhouse zone thumbnails in robot management

### Iconography
- Material Icons CDN for UI elements (sensors, robots, plants, tools)
- Custom status icons: circle with inner indicator for robot states
- Badge icons: leaf for organic, shield for certified

## Interaction Patterns

### Real-Time Updates
- WebSocket connection indicator in top navigation
- Smooth number transitions for changing sensor values
- Subtle pulse animation on active sensor cards
- Toast notifications for critical alerts (slide-in from top-right)

### Role-Based UI
- Superadmin: Full access, user management section
- Admin: Configuration, maintenance scheduling
- Teknisi: Sensor calibration, robot management
- Customer: E-commerce, forum, read-only monitoring

### Loading States
- Skeleton screens for dashboard cards and data tables
- Shimmer effect on loading metric values
- Progressive data loading (prioritize critical sensors)

### Micro-Interactions
- Card elevation on hover (shadow-lg transition)
- Ripple effect on buttons (Material Design pattern)
- Toggle switches for sensor alerts
- Drag-and-drop for dashboard customization

## Accessibility
- ARIA labels for all sensor readings and status indicators
- Keyboard shortcuts for dashboard navigation (Alt+D, Alt+S, Alt+R)
- High contrast mode toggle
- Screen reader announcements for alert changes
- Minimum 16px font size for data values

## Performance
- Lazy load charts below fold
- Virtual scrolling for large data tables (100+ rows)
- Image optimization with srcset for product photos
- Service worker for offline sensor data caching (last 24 hours)

**Design Tone**: Professional, data-driven, agricultural aesthetic with modern IoT sophistication. Clean interface that prioritizes actionable information while maintaining a calming, nature-inspired visual language suitable for long monitoring sessions.