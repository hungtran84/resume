// Downloads the CV as a PDF when the PDF button is clicked.
//
// html2pdf renders the print layout (/print) to one tall canvas and slices it at
// A4 height. The tweaks below stop it from cutting through lines of text.
function generatePDF() {
  // Get the print layout URL
  const printURL = new URL("print", window.location.href).href;

  // Fetch the print layout content
  fetch(printURL)
    .then((response) => response.text())
    .then((html) => {
      // Create a temporary container
      const container = document.createElement("div");
      container.innerHTML = html;

      // PDF-only tweaks. Scoped to .html2pdf__container so the live page behind
      // the overlay is unaffected. The web layout's 60px padding wastes a lot of
      // room on a printed page and pushes the last entry onto a mostly empty page.
      const style = document.createElement("style");
      style.textContent = `
        .html2pdf__container .main-wrapper { padding: 30px 60px 0 !important; }
        .html2pdf__container .cert-org { margin-bottom: 4px !important; }
        .html2pdf__container .pdf-keep-together { padding-top: 4px; }
        .html2pdf__container .main-wrapper .section:last-of-type { margin-bottom: 0 !important; }
        .html2pdf__container .main-wrapper .section:last-of-type .item:last-child { margin-bottom: 0 !important; }
      `;
      container.prepend(style);

      // html2pdf cannot "keep with next", so a heading can be stranded at the
      // bottom of a page. Wrap each section heading together with everything up
      // to and including the first entry below it, and treat that as one block.
      container.querySelectorAll(".section-title").forEach((title) => {
        const group = document.createElement("div");
        group.className = "pdf-keep-together";
        title.before(group);
        group.appendChild(title);
        let next = group.nextElementSibling;
        while (next) {
          group.appendChild(next);
          if (next.classList.contains("item")) break;
          next = group.nextElementSibling;
        }
      });

      // Get name from the DOM (as defined in data.yml)
      const name = document.querySelector(".name").textContent;
      // Format filename: replace spaces with underscores and append _resume.pdf
      const filename = `${name.replace(/\s+/g, "_")}_Resume.pdf`;

      // Configure pdf options
      const opt = {
        // [top, left, bottom, right] in mm. These are ~10mm but deliberately not
        // round: html2pdf computes page-break positions from the container's
        // rounded pixel width, yet slices the canvas using its own width. With a
        // plain 10mm margin the container is 718.11px wide, so the two disagree
        // by ~2px per page and each page ends up clipping the top of the next
        // block. 10.025mm side margins give a 717.9px container (718px rounded,
        // a 1436px canvas at 2x) and 10.1mm top/bottom margins give a 1046.2px
        // page body, so both calculations agree on a 1046px page height.
        margin: [10.1, 10.025, 10.1, 10.025],
        filename: filename,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          letterRendering: true,
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },
        // The page is rendered as one tall canvas and sliced at A4 height, so
        // without this a page break can land in the middle of a line of text.
        // Elements matching `avoid` are pushed to the next page instead of being
        // split. Ordered coarse -> fine so an entry longer than one page still
        // breaks between bullets rather than inside one.
        pagebreak: {
          mode: ["css", "legacy"],
          avoid: [
            ".pdf-keep-together",
            ".container-block",
            ".item",
            ".section-title",
            "h3",
            "p",
            "li",
          ],
        },
      };

      // Generate PDF
      html2pdf()
        .set(opt)
        .from(container)
        .save()
        .catch((err) => console.error("Error generating PDF:", err));
    })
    .catch((err) => console.error("Error fetching print layout:", err));
}
