# Product Owner Input Guide

This guide helps Product Owners write effective functional specifications that can be parsed and converted into actionable development tasks.

## Overview

The Functional Spec Planner plugin processes your specifications through several stages:

1. **PO Input** → Raw specification document (what you write)
2. **Feature Spec** → Structured feature document
3. **User Stories** → Individual user story documents
4. **Tasks** → Granular development tasks with dependencies
5. **GitHub Issues** → Trackable issues in your repository

## Writing Effective Specifications

### Structure Your Document

Your specification should include:

1. **Feature Overview**
   - What is being built
   - Why it's valuable
   - Who it's for

2. **User Stories**
   - Specific user needs
   - Clear acceptance criteria
   - Functional requirements

3. **Technical Context** (optional but helpful)
   - Architecture considerations
   - Integration points
   - Performance requirements

### Best Practices

#### Be Specific
❌ "Users should be able to manage their profiles"
✅ "Users should be able to update their email, password, and profile picture, with validation and confirmation emails"

#### Focus on User Value
❌ "We need a new API endpoint"
✅ "Users need to receive real-time notifications when someone comments on their posts"

#### Include Acceptance Criteria
❌ "The search should work well"
✅ "Search should return results within 200ms for queries up to 100 characters, with fuzzy matching and relevance ranking"

#### Define Edge Cases
❌ "Users can upload files"
✅ "Users can upload files up to 10MB in size. Supported formats: JPG, PNG, PDF. Show validation errors for unsupported formats or oversized files."

#### Separate Features and Stories
- **Feature**: "User Profile Management" (high-level capability)
- **User Story**: "Update Profile Picture" (specific functionality)

## Document Format

### Option 1: Simple Markdown

```markdown
# Feature: User Authentication

## Overview
Secure user authentication system with email/password login,
registration, and password reset functionality.

## User Stories

### User Registration
As a new user, I want to create an account with my email and password,
so that I can access the application.

**Acceptance Criteria:**
- Email validation (format and uniqueness)
- Password requirements: 8+ chars, 1 uppercase, 1 number
- Confirmation email sent
- Account activation via email link

### User Login
As a registered user, I want to log in with my credentials,
so that I can access my account.

**Acceptance Criteria:**
- Email and password authentication
- Invalid credentials show clear error message
- Session created upon successful login
- "Remember me" option for persistent session
```

### Option 2: Structured Sections

```markdown
# Feature: Dashboard Analytics

## Business Context
Provide users with insights into their usage patterns and performance
metrics to help them make data-driven decisions.

## Goals
1. Increase user engagement by 30%
2. Reduce support tickets related to usage questions
3. Enable self-service analytics

## User Stories

### US-1: View Usage Statistics
**User Role**: Premium subscriber
**Need**: View my usage statistics for the past 30 days
**Value**: Make informed decisions about my subscription level

**Functional Requirements:**
1. Display total API calls, storage used, bandwidth consumed
2. Show daily breakdown with interactive chart
3. Compare current period to previous 30 days
4. Export data as CSV

**Acceptance Criteria:**
Given I'm a premium subscriber
When I navigate to the Dashboard page
Then I see usage statistics for the past 30 days
And I can toggle between daily/weekly/monthly views
And I can export the data as CSV

**Edge Cases:**
- New users with < 30 days of data: show available data with notice
- Users who downgraded: show only data for current tier
- Data refresh: update statistics every 5 minutes
```

## Common Pitfalls to Avoid

### Too Vague
❌ "Improve the user experience"
✅ "Reduce checkout completion time from 5 steps to 3 steps, with inline validation and saved payment methods"

### Implementation Over Outcome
❌ "Add a Redis cache layer"
✅ "Reduce page load time to under 1 second for returning users"

### Missing Acceptance Criteria
❌ "Users can search for products"
✅ "Users can search products by name, category, or SKU with results appearing in under 500ms, showing 20 results per page with pagination"

### Unclear Scope
❌ "Build a reporting system"
✅ "Enable users to generate and download monthly sales reports in PDF format, with filters for date range, product category, and region"

## Examples

### Example 1: E-commerce Feature

```markdown
# Feature: Shopping Cart Management

## Overview
Enable users to add products to a cart, modify quantities, and
proceed to checkout. Cart should persist across sessions.

## User Stories

### Add to Cart
As a shopper, I want to add products to my cart, so that I can
purchase multiple items in a single transaction.

**Requirements:**
- "Add to Cart" button on product pages
- Visual confirmation when item added
- Cart icon updates with item count
- Quantity selector (1-99)

**Acceptance Criteria:**
- Click "Add to Cart" adds 1 item to cart
- Clicking again increases quantity
- Cart persists when user logs out/in
- Maximum 99 of any single item

### Modify Cart Contents
As a shopper, I want to change quantities or remove items,
so that I can adjust my order before purchasing.

**Requirements:**
- Quantity adjustment controls (+ / -)
- Remove item button
- Real-time subtotal updates
- Undo option for removed items (30 seconds)

**Acceptance Criteria:**
- Increase/decrease quantity updates subtotal immediately
- Remove item shows undo notification
- Undo restores item to previous quantity
- Empty cart shows helpful message with "Continue Shopping" CTA
```

### Example 2: API Feature

```markdown
# Feature: RESTful API for Customer Data

## Technical Context
Provide third-party integrations with secure, rate-limited access
to customer data via RESTful API with OAuth2 authentication.

## User Stories

### API Authentication
As an integration developer, I want to authenticate via OAuth2,
so that I can securely access the API on behalf of users.

**Requirements:**
- OAuth2 authorization code flow
- Access tokens (1 hour expiry)
- Refresh tokens (30 day expiry)
- Token revocation endpoint

**Acceptance Criteria:**
- Client credentials registration process
- Authorization URL redirects to user consent screen
- Exchange authorization code for access token
- Refresh token extends session without re-auth
- Revoked tokens return 401 Unauthorized

**Rate Limits:**
- 100 requests per minute per client
- 10,000 requests per day per client
- Return 429 with Retry-After header when exceeded
```

## Questions?

If you're unsure about how to structure your specification:

1. Start simple - write what you know
2. Run `/spec-parse` on your document
3. Review the generated Feature and User Story documents
4. Refine your input based on the output
5. Run `/spec-update` to regenerate

The system is designed to work with various input formats. Don't let
perfect be the enemy of good - start writing and iterate!

## Getting Help

- `/spec-help` - Interactive help guide
- `/spec-help --examples` - More examples
- Check generated specs in `./specs/` to see the output format
