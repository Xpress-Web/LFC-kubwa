import { safeUrl } from "../utils/security";
import "./Books.css";
import useWebsiteData from "../hooks/useWebsiteData";
import { useSite } from "../hooks/useSiteContent";

export default function Books() {
  const { data: books, loading, error } = useWebsiteData("books");
  const { t } = useSite();

  return (
    <section className="books-page">

      <div className="books-header">
        <span>{t("books.label")}</span>

        <h1>{t("books.title")}</h1>

        <p>{t("books.text")}</p>
      </div>

      {loading && (
        <div className="books-loading">
          Loading books...
        </div>
      )}

      {!loading && books.length === 0 && (
        <p className="section-copy" style={{ textAlign: "center" }}>
          {error
            ? "We could not load the library right now. Please refresh in a moment."
            : "No books to show yet. Please check back soon."}
        </p>
      )}

      <div className="book-grid">

        {books.map((book) => {
          const cover = safeUrl(book.cover);
          const readUrl = safeUrl(book.readLink) || safeUrl(book.file);
          const downloadUrl = safeUrl(book.downloadLink) || safeUrl(book.file);

          return (
            <article className="book-card" key={book.id}>

              <div className="book-image">
                {cover && (
                  <img
                    src={cover}
                    alt={book.title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}
              </div>

              <div className="book-content">

                <span className="book-label">
                  {(book.type || "e-Book").toUpperCase()}
                </span>

                <h2>{book.title}</h2>

                {book.author && <p>{book.author}</p>}

                <div className="book-buttons">

                  {readUrl && (
                    <a
                      href={readUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="read-book"
                    >
                      Read Online
                    </a>
                  )}

                  {downloadUrl && (
                    <a
                      href={downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="download-book"
                    >
                      Download
                    </a>
                  )}

                </div>

              </div>

            </article>
          );
        })}

      </div>

    </section>
  );
}