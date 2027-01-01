# CONTEXT - Nesaga Learning Web App (NLC)

## Overview

Nesaga Learning Community (NLC) is a multi-school, multi-major learning platform for PKL (Praktik Kerja Lapangan) track management. The application focuses on published Track Belajar (learning tracks) and their Phase -> Sub-Phase -> Material hierarchy, while maintaining the PKL domain tables in the database for future features.

## Ubiquitous Domain Vocabulary

- **Sekolah (School)**: Tenant boundary for majors, users, and curriculum tracks. Platform admins (`schoolId = null`) manage all schools; school admins manage their own school.
- **Jurusan (Major)**: Scoped to a single school via `majors.school_id`.
- **Siswa (Student)**: Learner with a `student_profiles` record containing school, optional major, class, and gender data. Sees published tracks matching their school and major (or tracks with no major restriction).
- **Mentor**: School-scoped manager (`users.school_id`) that manages curriculum tracks and materials for their school.
- **Admin**: Platform or school administrator managing schools, majors, and users (ADMIN, MENTOR, SISWA). Deactivation uses `isActive`; accounts are not hard-deleted.
- **Track Belajar / Track Pembelajaran**: Management-facing name is "Track Belajar"; student-facing name is "Track Pembelajaran". A `curriculum_tracks` record belongs to a school with an optional major and contains ordered phases.
- **Fase (Phase)**: Ordered section inside a track.
- **Sub-Fase (Sub-Phase)**: Ordered section inside a phase.
- **Materi (Material)**: Ordered lesson inside a sub-phase with rich HTML content, file attachments (`attachments` JSONB), and video recommendations (`video_recommendations` JSONB).
- **PKL Tables (Dormant)**: `school_batches`, `pkl_placements`, and `student_notes` exist in schema for future PKL placement features; they have no UI or routes yet.

## Key Architectural & Business Rules

1. **Monolith SvelteKit**: Svelte 5 runes, SvelteKit server load/actions, TypeScript, and Drizzle ORM on PostgreSQL.
2. **Multi-School Scoping**: Server-side access control is enforced in services and route guards. Public track pages show published tracks. Management routes are restricted to ADMIN and MENTOR with school scoping.
3. **Authentication**: Email/password login with Lucia sessions and bcrypt password hashes. Roles are `ADMIN`, `MENTOR`, and `SISWA`. Google OAuth and password reset OTP UI are not part of the current interface, though their tables remain in schema.
4. **Storage**: Local filesystem storage (`uploads/` or `UPLOADS_DIR`) served through `/uploads/[...path]`. Upload and delete endpoints require ADMIN or MENTOR.
5. **Content Safety**: Rich HTML material content is sanitized on save/read. Destructive actions require `ConfirmModal` confirmation.
6. **Shared UI Components**: Reusable controls live in `src/lib/components/ui/` (`FilterBar`, `FormDrawer`, `ConfirmModal`, `CustomSelect`, `TextInput`, `TextArea`, `ToggleSwitch`, `EmptyState`, `PaginationFooter`, `PageHeaderCard`).
7. **Track Reader**: `src/lib/components/TrackReader.svelte` renders published tracks consistently for public and student routes.
