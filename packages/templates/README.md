# @arunraj.today/templora-templates

Use the matching @arunraj.today/templora-core SDK to render 13 layouts across 18 palettes. The artDirection export maps each ID to its layout and theme. Call upgradeTemplate from @arunraj.today/templora-core/design on a built-in before customizing the returned v2 blocks or assigning a new ID. Existing v2 drafts preserve their saved layout.

234 standalone version 1 email designs for Templora. Use with Node.js 22.13+ and ESM. The original 24 designs appear under Essentials in the designer. Each topic below adds ten distinct scenarios.

| Topic                      | Example ID             |
| -------------------------- | ---------------------- |
| Account security           | `new-device`           |
| Access and privacy         | `access-request`       |
| Product onboarding         | `team-invite`          |
| Subscriptions              | `trial-start`          |
| Shopping and offers        | `cart-saved`           |
| Delivery and pickup        | `order-packed`         |
| Returns and repairs        | `return-approved`      |
| Invoicing and expenses     | `quote-ready`          |
| Hiring                     | `application-received` |
| People and workplace       | `first-day`            |
| Projects and teamwork      | `task-assigned`        |
| Events and webinars        | `event-announcement`   |
| Learning and courses       | `course-enrolled`      |
| Customer support           | `case-assigned`        |
| Service status             | `maintenance-planned`  |
| Developer tools            | `build-failed`         |
| Travel and stays           | `stay-confirmed`       |
| Appointments and services  | `appointment-booked`   |
| Community and volunteering | `member-welcome`       |
| Newsletters and marketing  | `newsletter-opt-in`    |
| Sales and client relations | `discovery-followup`   |

```js
import { templates, previewData, templateTopics } from "@arunraj.today/templora-templates";
const hiring = templates.filter((t) => templateTopics[t.id] === "Hiring");
console.log(
  hiring.map((t) => t.id),
  previewData("interview-rescheduled"),
);
console.log(
  templates.map((t) => t.id),
  previewData("welcome"),
);
```

Use previewData only for previews. Clone a design with structuredClone before editing. Pass an ID and real data to Templora.render from @arunraj.today/templora-core.

Each additional scenario accepts an optional name, a required HTTPS actionUrl and scenario-specific fields. Check template.variables for exact requirements. Promotional designs can also require a preferencesUrl. Connect this link to your own working preference center before sending. The package provides editable content only.
