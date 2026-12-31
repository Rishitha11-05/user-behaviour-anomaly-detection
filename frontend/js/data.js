/* User Behaviour — configuration and demo data
 *
 * API_URL
 *   Leave empty to use the built-in demo scoring engine (works offline).
 *   To use the trained Random Forest, start the API (see README) and set:
 *       API_URL: "http://127.0.0.1:8000"
 *   The page falls back to the demo engine if the API cannot be reached.
 */
/* Everything is stored in ONE object so app.js can read it as window.USERBEHAVIOUR. Edit values here, not in app.js. */
window.USERBEHAVIOUR = {
  /* Empty = use the built-in demo scoring engine (works offline). */
  API_URL: "",

  /* Where the Contact form sends its mailto message. */
  CONTACT_EMAIL: "rishitha.yachamaneni@gmail.com",

  /* Score bands (0-100). Risk starts at 50, as in the earlier demo. */
  /* Score 0-24 = Safe, 25-49 = Watch, 50-100 = Risk. */
  BANDS: { watch: 25, risk: 50 },

  /* The 13 base behaviour signals that the trained model also uses.
     max   = most points this signal can add to the demo score
     free  = amount that is considered ordinary and adds nothing
     cap   = amount at which the signal adds its full points            */
  /* One entry per input box. key = name used by the model, group = box heading, label/hint = text shown, */
  /* def = starting value, noun = how it is worded in the "what drove this score" list. */
  FEATURES: [
    { key: "logon_count",       group: "Sign-ins",     label: "Sign-ins today",          hint: "Logins that day",                    def: 2,  max: 3,  free: 6,  cap: 20,  noun: "sign-ins" },
    { key: "logon_after_hours", group: "Sign-ins",     label: "After-hours sign-ins",    hint: "Before 7:00 or after 18:00",         def: 0,  max: 10, free: 0,  cap: 4,   noun: "sign-ins outside work hours" },
    { key: "logon_weekend",     group: "Sign-ins",     label: "Weekend sign-ins",        hint: "Saturday or Sunday",                 def: 0,  max: 4,  free: 0,  cap: 2,   noun: "weekend sign-ins" },
    { key: "logon_distinct_pcs",group: "Sign-ins",     label: "Different computers",     hint: "Computers used that day",            def: 1,  max: 6,  free: 2,  cap: 6,   noun: "different computers used" },

    { key: "usb_connects",      group: "USB drives",   label: "USB drives plugged in",   hint: "Connections that day",               def: 0,  max: 22, free: 0,  cap: 5,   noun: "USB connections" },
    { key: "usb_after_hours",   group: "USB drives",   label: "Plugged in after hours",  hint: "Outside work hours",                 def: 0,  max: 14, free: 0,  cap: 3,   noun: "USB connections outside work hours" },

    { key: "file_count",        group: "Files copied", label: "Files copied",            hint: "Copies that day",                    def: 3,  max: 12, free: 0,  cap: 60,  noun: "files copied" },
    { key: "file_after_hours",  group: "Files copied", label: "Copied after hours",      hint: "Outside work hours",                 def: 0,  max: 10, free: 0,  cap: 10,  noun: "files copied outside work hours" },
    { key: "file_exe",          group: "Files copied", label: ".exe files copied",       hint: "Programs, not documents",            def: 0,  max: 20, free: 0,  cap: 3,   noun: "program (.exe) files copied" },

    { key: "email_count",       group: "Email",        label: "Emails sent",             hint: "Total that day",                     def: 12, max: 3,  free: 40, cap: 150, noun: "emails sent" },
    { key: "email_external",    group: "Email",        label: "To outside addresses",    hint: "Recipients outside the company",     def: 2,  max: 10, free: 3,  cap: 20,  noun: "emails to outside addresses" },
    { key: "email_attachments", group: "Email",        label: "With attachments",        hint: "Emails carrying a file",             def: 2,  max: 6,  free: 5,  cap: 25,  noun: "emails with attachments" },
    { key: "email_size_mb",     group: "Email",        label: "Total size sent (MB)",    hint: "All emails combined",                def: 3,  max: 6,  free: 10, cap: 80,  noun: "MB of email sent" }
  ],

  /* Combinations that matter more than the sum of their parts */
  /* Two behaviours together add extra points (e.g. USB + file copying after hours) because the pair is more worrying than either alone. */
  COMBOS: [
    { id: "usb_files", points: 10, text: "USB use and file copying after hours together",
      test: v => v.usb_after_hours > 0 && (v.file_count >= 10 || v.file_after_hours > 0) },
    { id: "files_mail", points: 8, text: "Many files copied and many emails sent outside",
      test: v => v.file_count >= 20 && v.email_external >= 10 }
  ],

  /* The example buttons (Typical day, Busy day, ...). Each fills every box with ready-made numbers. */
  PRESETS: [
    { id: "typical", name: "Typical day",
      values: { logon_count: 2, logon_after_hours: 0, logon_weekend: 0, logon_distinct_pcs: 1, usb_connects: 0, usb_after_hours: 0, file_count: 3, file_after_hours: 0, file_exe: 0, email_count: 12, email_external: 2, email_attachments: 2, email_size_mb: 3 } },
    { id: "busy", name: "Busy day",
      values: { logon_count: 9, logon_after_hours: 0, logon_weekend: 0, logon_distinct_pcs: 2, usb_connects: 1, usb_after_hours: 0, file_count: 25, file_after_hours: 0, file_exe: 0, email_count: 70, email_external: 8, email_attachments: 14, email_size_mb: 25 } },
    { id: "usb", name: "Late-night USB copy",
      values: { logon_count: 3, logon_after_hours: 3, logon_weekend: 0, logon_distinct_pcs: 2, usb_connects: 3, usb_after_hours: 3, file_count: 60, file_after_hours: 55, file_exe: 2, email_count: 6, email_external: 1, email_attachments: 0, email_size_mb: 1 } },
    { id: "mail", name: "Large email to outside",
      values: { logon_count: 4, logon_after_hours: 0, logon_weekend: 0, logon_distinct_pcs: 1, usb_connects: 0, usb_after_hours: 0, file_count: 30, file_after_hours: 0, file_exe: 0, email_count: 85, email_external: 40, email_attachments: 25, email_size_mb: 120 } }
  ]
};
