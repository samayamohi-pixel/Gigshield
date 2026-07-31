# GigMate Pro

Build a complete frontend-only React + Vite web application called "GigShield".

IMPORTANT:

Use the attached UI concept image as the PRIMARY visual reference.

The generated frontend should closely match the design language of the image, including:

- overall layout

- spacing

- typography

- card design

- colors

- rounded corners

- shadows

- component hierarchy

- visual hierarchy

- overall friendliness

You MAY improve:

- spacing

- typography

- button styles

- icons

- colors

- alignment

- responsiveness

- visual polish

BUT DO NOT change:

- page structure

- navigation

- user flow

- features

- information hierarchy

I want the final UI to feel like a polished version of the attached design, not a completely different design.

---

## ABOUT GIGSHIELD

GigShield is an AI-powered web application that helps gig workers such as delivery partners, drivers, house helpers, freelancers and other gig workers manage their work and finances.

Users can:

- Track earnings

- Add completed jobs

- View job history

- Get AI assistance

- Save towards financial goals

- Generate complaint letters

- Report unsafe work

- View weekly summaries

The users are everyday workers, NOT professionals.

The interface should feel extremely simple, welcoming, trustworthy and easy to understand.

The application should feel closer to:

- Google Pay

- PhonePe

- Uber Driver

- Airbnb

NOT:

- Corporate dashboards

- Analytics software

- Admin panels

---

## TECH STACK

React + Vite

TypeScript

Tailwind CSS

shadcn/ui

React Router

Lucide Icons

Framer Motion (only subtle animations)

Component-based architecture

Responsive on Desktop, Tablet and Mobile

---

## DESIGN STYLE

Modern

Minimal

Friendly

Premium

Soft

Lots of whitespace

Large rounded cards

Large touch-friendly buttons

Subtle shadows

Professional typography

No clutter

No glassmorphism

No excessive gradients

No neon colors

---

## COLOR PALETTE

Primary Blue

#2563EB

Background

#F8FAFC

Cards

White

Primary Text

#111827

Secondary Text

#6B7280

Status only:

Green

Orange

Red

Use colors sparingly.

---

## AUTHENTICATION

Create separate Login and Sign Up pages.

Login

Fields

Email

Password

Buttons

Login

Create Account

Sign Up

Fields

Full Name

Email

Password

Confirm Password

Button

Create Account

Use placeholder authentication functions with TODO comments for Supabase integration.

---

## SIDEBAR

Dashboard

Add Work

Job History

AI Assistant

Savings

Complaint Generator

Unsafe Report

Weekly Summary

Profile

Desktop:

Sidebar

Mobile:

Bottom Navigation

---

## DASHBOARD

Simple and uncluttered.

Include only:

Greeting

Today's Earnings

Today's Status

Today's Status combines:

Fair Pay

Fatigue Detection

Example

😊 Good

Fair Pay: Good

Fatigue: Low

Savings Goal

Progress Bar

One AI Insight Card

Example:

"Swiggy paid 18% more than Uber today."

One small Weekly Earnings chart

Large "Add Work" button

Do NOT add multiple charts.

Do NOT use tables.

Keep plenty of whitespace.

---

## ADD WORK

Simple manual entry form.

Fields

Work Category

Platform

Role (optional)

Hours Worked

Amount Earned

Distance (optional)

Notes

Save Work

Use modern dropdowns and clean inputs.

---

## JOB HISTORY

Do NOT use tables.

Group jobs by Platform.

Example

Swiggy

₹6850 Earned

12 Jobs

▼ Expand

When expanded:

Today

Yesterday

21 Jul

etc.

Same for:

Uber

Rapido

Zomato

Blinkit

Use platform logos where appropriate.

---

## AI ASSISTANT

Friendly chatbot interface.

Initially show suggested prompts.

Examples

Is my pay fair?

Help me save money.

Write a complaint.

Report unsafe work.

Best time to work?

Provide placeholder response function for future Groq integration.

---

## SAVINGS

Savings Goal

Progress Bar

Current Savings

Goal Amount

Remaining Amount

AI Savings Suggestion Card

Minimal and clean.

---

## COMPLAINT GENERATOR

Simple form.

Fields

Platform

Complaint Type

Description

Additional Notes

Button

Generate Complaint

After clicking Generate Complaint:

Show loading state.

Then display a professional complaint preview inside a large card.

Title

AI Generated Complaint

Buttons

Copy

Download

Generation should use a placeholder function ready for Groq integration.

---

## UNSAFE REPORT

Show large touch-friendly issue cards.

Examples

Unsafe Pay

Harassment

Accident

Scam

Other

When a user selects one,

open a modal.

Modal Fields

Location

Description

Button

Generate Report

After clicking,

display

AI Generated Unsafe Report

inside a preview card.

Buttons

Copy

Download

Generation should use a placeholder function ready for Groq integration.

---

## WEEKLY SUMMARY

Minimal page.

One weekly earnings chart.

Jobs Completed

Hours Worked

AI Weekly Summary Card

Avoid excessive analytics.

---

## PROFILE

Simple profile page.

Name

Email

Logout Button

Placeholder only.

---

## REUSABLE COMPONENTS

Sidebar

Bottom Navigation

Navbar

Stat Card

Platform Card

Progress Card

Chart Card

Chat Window

Modal

Buttons

Inputs

Dropdowns

Cards

Loading Skeletons

Toast Notifications

Empty States

---

## ANIMATIONS

Very subtle.

Smooth page transitions

Button hover

Card hover

Small loading animations

No excessive motion.

---

## CODE QUALITY

Generate clean production-quality code.

Use reusable components.

Use a scalable folder structure.

Add placeholder functions with TODO comments wherever backend integration is required.

The frontend should be easy to connect later with:

- Supabase Authentication

- Supabase Database

- Groq API

- OCR

- Computer Vision

without changing the UI structure.

---

## FINAL INSTRUCTION

Generate the COMPLETE frontend in one generation.

Do NOT omit any page.

Do NOT simplify features.

Do NOT redesign the product.

Follow the attached UI concept closely while improving only the visual polish.

The final result should look like a premium, modern consumer application that hackathon judges would immediately find intuitive, polished and production-ready.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/54be15a8-7f2d-4fc1-825a-022dc22f41c2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
