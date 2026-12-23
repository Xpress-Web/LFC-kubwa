// -----------------------------------------------------------------------
// Everything the admin can change on the public website.
//
// `default` is what the site shows until the admin saves something, so no
// page is ever empty. Use {church} for "Church name, branch" and {name}
// for just the church name — they are filled in automatically.
// Use a new line (Enter) in a text where the page should break the line.
// type: "text" (one line) | "textarea" (paragraph) | "image" (picture)
// -----------------------------------------------------------------------

const hero = (id, title, text, extra = []) => [
  { key: `${id}.hero.image`, label: "Banner picture", type: "image" },
  { key: `${id}.hero.title`, label: "Banner heading", type: "text", default: title },
  { key: `${id}.hero.text`, label: "Text under the heading", type: "textarea", default: text },
  ...extra,
];

const ministry = (n, name, text) => [
  { key: `ministries.m${n}.image`, label: `Ministry ${n} picture`, type: "image" },
  { key: `ministries.m${n}.name`, label: `Ministry ${n} name`, type: "text", default: name },
  { key: `ministries.m${n}.text`, label: `Ministry ${n} description`, type: "textarea", default: text },
];

export const SITE_PAGES = [
  {
    id: "home",
    label: "Home Page",
    fields: [
      { key: "home.welcome.label", label: "Welcome strip: small label", type: "text", default: "WELCOME HOME" },
      { key: "home.welcome.title", label: "Welcome strip: heading", type: "text", default: "There is a place for you here." },
      {
        key: "home.welcome.text",
        label: "Welcome strip: paragraph",
        type: "textarea",
        default:
          "Whether you are visiting for the first time or looking for a church family, we would love to worship with you, hear the Word together and grow in faith.",
      },
      { key: "home.welcome.button", label: "Welcome strip: link name", type: "text", default: "Plan Your Visit" },
      { key: "home.who.image", label: "Who We Are: picture", type: "image" },
      { key: "home.who.label", label: "Who We Are: small label", type: "text", default: "WHO WE ARE" },
      { key: "home.who.title", label: "Who We Are: heading", type: "text", default: "A church built around the Word and faith." },
      {
        key: "home.who.text1",
        label: "Who We Are: first paragraph",
        type: "textarea",
        default:
          "{church} is a community of believers committed to knowing God, growing in His Word, discovering purpose and making a difference in the lives of others.",
      },
      {
        key: "home.who.text2",
        label: "Who We Are: second paragraph",
        type: "textarea",
        default:
          "Our services are centered on biblical teaching, prayer, worship and practical faith for everyday life.",
      },
      { key: "home.stat1.value", label: "Number 1: big text", type: "text", default: "2" },
      { key: "home.stat1.label", label: "Number 1: name", type: "text", default: "Sunday Services" },
      { key: "home.stat2.value", label: "Number 2: big text", type: "text", default: "5:30" },
      { key: "home.stat2.label", label: "Number 2: name", type: "text", default: "Prayer Hour" },
      { key: "home.stat3.value", label: "Number 3: big text", type: "text", default: "Faith" },
      { key: "home.stat3.label", label: "Number 3: name", type: "text", default: "Our Lifestyle" },
      { key: "home.cta.label", label: "Bottom banner: small label", type: "text", default: "YOU ARE WELCOME HERE" },
      { key: "home.cta.title", label: "Bottom banner: heading", type: "text", default: "We'd love to worship\nwith you." },
      { key: "home.cta.text", label: "Bottom banner: text", type: "text", default: "Come as you are. Let's grow together in faith." },
    ],
  },
  {
    id: "about",
    label: "About Page",
    fields: [
      { key: "about.hero.image", label: "Top picture", type: "image" },
      { key: "about.hero.label", label: "Top: small label", type: "text", default: "WHO WE ARE" },
      { key: "about.hero.title1", label: "Top heading (first line)", type: "text", default: "Faith that" },
      { key: "about.hero.title2", label: "Top heading (coloured line)", type: "text", default: "changes lives." },
      {
        key: "about.hero.text",
        label: "Top paragraph",
        type: "textarea",
        default:
          "{church} is a local expression of the Winners' family committed to raising people who know God and live by His Word.",
      },
      { key: "about.story.label", label: "Our Story: small label", type: "text", default: "OUR STORY" },
      { key: "about.story.title", label: "Our Story: heading", type: "text", default: "A place to know God,\ngrow and serve." },
      {
        key: "about.story.text1",
        label: "Our Story: first paragraph",
        type: "textarea",
        default:
          "{church} is a local expression of the Winners' family committed to raising people who know God and live by His Word.",
      },
      {
        key: "about.story.text2",
        label: "Our Story: second paragraph",
        type: "textarea",
        default:
          "We welcome families, young people, children and everyone seeking a deeper relationship with Christ.",
      },
      { key: "about.values.label", label: "Values: small label", type: "text", default: "WHAT WE STAND FOR" },
      { key: "about.values.title", label: "Values: heading", type: "text", default: "Faith. Family. Service." },
      { key: "about.v1.title", label: "Value 1: name", type: "text", default: "Faith" },
      { key: "about.v1.text", label: "Value 1: text", type: "textarea", default: "Growing in God's Word and building a life centered on faith." },
      { key: "about.v2.title", label: "Value 2: name", type: "text", default: "Family" },
      { key: "about.v2.text", label: "Value 2: text", type: "textarea", default: "Creating a welcoming community where people can connect and grow together." },
      { key: "about.v3.title", label: "Value 3: name", type: "text", default: "Service" },
      { key: "about.v3.text", label: "Value 3: text", type: "textarea", default: "Using our gifts to serve God, His church and the people around us." },
      { key: "about.leader.image", label: "Leadership: picture", type: "image" },
      { key: "about.leader.label", label: "Leadership: small label", type: "text", default: "CHURCH LEADERSHIP" },
      { key: "about.leader.title", label: "Leadership: heading", type: "text", default: "Serving with\nfaith and purpose." },
      { key: "about.leader.highlight", label: "Leadership: highlight line", type: "text", default: "Faithful service. Sound teaching. Practical ministry." },
      {
        key: "about.leader.text",
        label: "Leadership: paragraph (pastor name, message)",
        type: "textarea",
        default:
          "This section is ready for the approved pastor/leadership information and photograph you want the church to publish.",
      },
    ],
  },
  {
    id: "sermons",
    label: "Sermons Page",
    fields: hero("sermons", "Sermons", "Listen to messages that strengthen your faith and deepen your walk with God."),
  },
  {
    id: "events",
    label: "Events Page",
    fields: hero("events", "Events", "Join us for services, fellowships and special gatherings."),
  },
  {
    id: "books",
    label: "e-Books Page",
    fields: [
      { key: "books.label", label: "Small label", type: "text", default: "RESOURCES" },
      { key: "books.title", label: "Heading", type: "text", default: "e-Book Library" },
      {
        key: "books.text",
        label: "Text under the heading",
        type: "textarea",
        default: "Discover books that encourage faith, spiritual growth and a deeper walk with God.",
      },
    ],
  },
  {
    id: "gallery",
    label: "Gallery Page",
    fields: [
      { key: "gallery.hero.image", label: "Banner picture", type: "image" },
      { key: "gallery.hero.title1", label: "Heading (first line)", type: "text", default: "Moments of" },
      { key: "gallery.hero.title2", label: "Heading (bold line)", type: "text", default: "faith." },
      {
        key: "gallery.hero.text",
        label: "Text under the heading",
        type: "textarea",
        default:
          "A visual story of worship, community, celebration and everything God is doing among us.",
      },
    ],
  },
  {
    id: "testimonies",
    label: "Testimonies Page",
    fields: [
      { key: "testimonies.hero.image", label: "Banner picture", type: "image" },
      { key: "testimonies.hero.label", label: "Small label", type: "text", default: "WHAT GOD HAS DONE" },
      { key: "testimonies.hero.title", label: "Banner heading", type: "text", default: "Testimonies" },
      {
        key: "testimonies.hero.text",
        label: "Text under the heading",
        type: "textarea",
        default: "Celebrating the faithfulness of God through the stories of His people.",
      },
    ],
  },
  {
    id: "ministries",
    label: "Ministries Page",
    fields: [
      ...hero("ministries", "Ministries", "Find your place to grow, serve and connect."),
      ...ministry(1, "Children", "Building a strong foundation of faith for children."),
      ...ministry(2, "Youth", "Helping young people grow, serve and lead."),
      ...ministry(3, "Men & Women", "Building godly homes and strong relationships."),
      ...ministry(4, "Media & Worship", "Serving through worship, sound, visuals and communication."),
    ],
  },
  {
    id: "prayer",
    label: "Prayer Page",
    fields: [
      ...hero("prayer", "Prayer Request", "Share your request and let us agree with you in faith."),
      { key: "prayer.pastor.image", label: "Pastor's picture", type: "image" },
      { key: "prayer.pastor.label", label: "Pastor card: small label", type: "text", default: "Praying With You" },
      { key: "prayer.pastor.name", label: "Pastor's name", type: "text", default: "Pastor Abraham Ogaji" },
      {
        key: "prayer.pastor.verse",
        label: "Scripture or message",
        type: "textarea",
        default:
          "\"Let us come boldly to the throne of grace, that we may obtain mercy and find grace to help in time of need.\" — Hebrews 4:16",
      },
    ],
  },
  {
    id: "giving",
    label: "Give Online Page",
    fields: [
      ...hero("giving", "Give Online", "Support the work of the ministry with a willing heart."),
      { key: "giving.heading", label: "Bank section heading", type: "text", default: "Bank Transfer" },
      { key: "giving.blessing.title", label: "Blessing heading", type: "text", default: "The Lord bless you as you give" },
      { key: "giving.blessing.prayer", label: "Closing prayer line", type: "text", default: "May the Lord return your giving to you a hundredfold. Amen." },
    ],
  },
  {
    id: "contact",
    label: "Contact Page",
    fields: [
      { key: "contact.hero.image", label: "Banner picture", type: "image" },
      { key: "contact.hero.title", label: "Banner heading", type: "text", default: "Let's Connect" },
      {
        key: "contact.hero.text",
        label: "Text under the heading",
        type: "textarea",
        default:
          "We would love to hear from you, pray with you and welcome you into our church family.",
      },
      { key: "contact.service.title", label: "Service times: name", type: "text", default: "Sunday Worship" },
      {
        key: "contact.service.times",
        label: "Service times (one per line)",
        type: "textarea",
        default: "7:00am – 9:00am\n9:00am – 11:00am",
      },
    ],
  },
  {
    id: "footer",
    label: "Footer (bottom of every page)",
    fields: [
      {
        key: "footer.text",
        label: "Short description",
        type: "textarea",
        default: "A place to encounter God's Word, grow in faith and build meaningful relationships.",
      },
    ],
  },
];

export const ALL_FIELDS = SITE_PAGES.flatMap((p) => p.fields);

export const DEFAULTS = Object.fromEntries(
  ALL_FIELDS.filter((f) => f.type !== "image").map((f) => [f.key, f.default ?? ""])
);

export const KEY_PATTERN = /^[a-z0-9._-]{1,80}$/;
