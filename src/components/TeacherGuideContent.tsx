import type { GreekVoiceStatus } from '../utils/greekSpeech';

interface TeacherGuideContentProps {
  onSwitchToSettings: () => void;
  voiceStatus?: GreekVoiceStatus;
  speechFailed?: boolean;
}

export function TeacherGuideContent({
  onSwitchToSettings,
  voiceStatus = 'ready',
  speechFailed = false,
}: TeacherGuideContentProps) {
  const showVoiceAlert =
    speechFailed || voiceStatus === 'missing' || voiceStatus === 'unsupported';

  return (
    <div className="space-y-5">
      {/* 1. Overview & 5 Steps */}
      <section className="rounded-2xl border border-[#c9d3f8] bg-[#f4f7ff] p-5 sm:p-6">
        <h3 className="mt-0 mb-2 flex items-center gap-2.5 text-[1.2rem] font-black text-[var(--ink)] sm:text-[1.28rem]">
          <span aria-hidden="true">🧭</span>
          <span>Πλήρης ροή της δραστηριότητας (Τα 5 βήματα)</span>
        </h3>
        <p className="m-0 text-[1.02rem] font-semibold leading-relaxed text-[var(--ink)]">
          Η εφαρμογή καθοδηγεί τον μαθητή βήμα προς βήμα σε μια ρεαλιστική αγορά:{' '}
          <strong>1. Επιλογή προϊόντων</strong> → <strong>2. Υπολογισμός κόστους</strong> →{' '}
          <strong>3. Πληρωμή στο ταμείο</strong> → <strong>4. Υπολογισμός ρέστων</strong> →{' '}
          <strong>5. Έλεγχος ρέστων ταμία</strong>.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-[#d6def9] bg-white p-3.5">
            <h4 className="mt-0 mb-1.5 text-[1.02rem] font-black text-[var(--brand-dark)]">
              1️⃣ Επιλογή προϊόντων &amp; Καλάθι
            </h4>
            <ul className="m-0 list-disc space-y-1 pl-5 text-[0.94rem] font-semibold leading-relaxed text-[var(--muted)]">
              <li>
                Ο μαθητής φιλτράρει τα είδη ανά κατηγορία (ή βλέπει <em>«🏪 Όλα»</em>) και πατά{' '}
                <strong>«＋ Προσθήκη»</strong>.
              </li>
              <li>
                Στο καλάθι ρυθμίζει ποσότητες (<strong>+ / −</strong>), αφαιρεί είδος ή πατά{' '}
                <strong>«↶ Αναίρεση τελευταίου προϊόντος»</strong>.
              </li>
              <li>
                Αν το πορτοφόλι είναι άδειο (<strong>0 €</strong>), η μετάβαση στο επόμενο βήμα
                παραμένει κλειδωμένη μέχρι να προστεθούν χρήματα.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#d6def9] bg-white p-3.5">
            <h4 className="mt-0 mb-1.5 text-[1.02rem] font-black text-[var(--brand-dark)]">
              2️⃣ Υπολογισμός συνολικού κόστους
            </h4>
            <ul className="m-0 list-disc space-y-1 pl-5 text-[0.94rem] font-semibold leading-relaxed text-[var(--muted)]">
              <li>
                Με <strong>1 τεμάχιο</strong> στο καλάθι, το Βήμα 2 παρακάμπτεται αυτόματα και
                προχωρά κατευθείαν στην πληρωμή.
              </li>
              <li>
                Με <strong>2+ τεμάχια</strong>, διαλέγει την πράξη (<strong>＋ Πρόσθεση</strong>),
                τοποθετεί τα προϊόντα στα κουτάκια (σύρσιμο ή πάτημα) και γράφει το σύνολο.
              </li>
              <li>
                Μπορεί να αλλάξει διάταξη σε <strong>«↔ Οριζόντια»</strong> ή{' '}
                <strong>«↕ Κάθετη πράξη»</strong> (Ευρώ &amp; Λεπτά).
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#d6def9] bg-white p-3.5">
            <h4 className="mt-0 mb-1.5 text-[1.02rem] font-black text-[var(--brand-dark)]">
              3️⃣ Έλεγχος πορτοφολιού &amp; Πληρωμή
            </h4>
            <ul className="m-0 list-disc space-y-1 pl-5 text-[0.94rem] font-semibold leading-relaxed text-[var(--muted)]">
              <li>
                Πρώτα ελέγχει αν του φτάνουν τα χρήματα (<em>«✓ Ναι» / «✗ Όχι»</em>). Αν έχετε
                κρύψει το σύνολο, μετράει πρώτα ένα-ένα τα κέρματα και χαρτονομίσματα του
                πορτοφολιού — εφόσον το μετρήσει σωστά, η εφαρμογή το θυμάται και δεν χρειάζεται να
                το ξαναμετρήσει όσο δεν αλλάζει το πορτοφόλι.
              </li>
              <li>
                Αν δεν φτάνουν, εμφανίζεται κουμπί άμεσης επιστροφής στο Βήμα 1 για να αφαιρέσει
                προϊόν. Αλλιώς, διαλέγει ποια χρήματα θα δώσει στο ταμείο.
              </li>
              <li>
                Αν πληρώσει <strong>ακριβώς</strong> το ποσό, η αγορά ολοκληρώνεται αμέσως.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#d6def9] bg-white p-3.5">
            <h4 className="mt-0 mb-1.5 text-[1.02rem] font-black text-[var(--brand-dark)]">
              4️⃣ &amp; 5️⃣ Ρέστα &amp; Έλεγχος ταμία
            </h4>
            <ul className="m-0 list-disc space-y-1 pl-5 text-[0.94rem] font-semibold leading-relaxed text-[var(--muted)]">
              <li>
                Στο <strong>Βήμα 4</strong> επιλέγει <strong>− Αφαίρεση</strong>, βάζει στη σωστή
                σειρά <em>Πλήρωσες − Κόστος</em> (οριζόντια ή κάθετα) και βρίσκει τα ρέστα.
              </li>
              <li>
                Στο <strong>Βήμα 5</strong> μετράει τα χρήματα του ταμία, κρίνει αν είναι{' '}
                <em>σωστά</em>, <em>λιγότερα</em> ή <em>περισσότερα</em> και υπολογίζει τη διαφορά.
              </li>
              <li>
                Μετά την επιτυχία, μπορεί να δοκιμάσει <strong>«↻ Άλλο παράδειγμα ταμία»</strong>{' '}
                ή να ολοκληρώσει με την <strong>Απόδειξη επιτυχίας</strong>.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 2. Student Math Supports & Navigation */}
      <section className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
        <h3 className="mt-0 mb-2.5 flex items-center gap-2.5 text-[1.14rem] font-black text-[var(--ink)] sm:text-[1.2rem]">
          <span aria-hidden="true">🧮</span>
          <span>Υποστηρικτικά εργαλεία μαθητή &amp; Νέα αγορά</span>
        </h3>
        <ul className="m-0 list-disc space-y-2 pl-6 text-[0.98rem] font-semibold leading-relaxed text-[var(--muted)]">
          <li>
            <strong>Οπτική βοήθεια μέτρησης:</strong> Στα Βήματα 2 και 4, το κουμπί{' '}
            <em>«🧮 Οπτική βοήθεια μέτρησης»</em> εμφανίζει κέρματα 1 € και λεπτών που ο μαθητής
            μπορεί να πατάει ένα-ένα για να μετράει (στην πρόσθεση) ή να διαγράφει (στην αφαίρεση).
          </li>
          <li>
            <strong>Παράδειγμα &amp; Υποδείξεις:</strong> Το <em>«Δες ένα παράδειγμα»</em> δείχνει
            αντίστοιχη πράξη, ενώ αν γίνει λάθος εμφανίζεται το κουμπί{' '}
            <strong>«Χρειάζομαι βοήθεια»</strong> με διαβαθμισμένες υποδείξεις.
          </li>
          <li>
            <strong>Επιστροφή χωρίς απώλεια προόδου:</strong> Ο μαθητής μπορεί να γυρίσει στο
            προηγούμενο βήμα ανά πάσα στιγμή χωρίς να χαθεί το καλάθι ή τα χρήματα που διάλεξε.
          </li>
          <li>
            <strong>Κουμπί «↻ Νέα αγορά»:</strong> Ξεκινά την άσκηση από την αρχή, αδειάζοντας το
            καλάθι και μηδενίζοντας το πορτοφόλι (0 €) ώστε να ορίσετε νέο ποσό για τον επόμενο
            μαθητή. Τα προϊόντα, οι τιμές και οι κανόνες σας παραμένουν αποθηκευμένα.
          </li>
          <li>
            <strong>🔍 Μέγεθος οθόνης (− / 100% / +):</strong> Στην αριστερή στήλη μπορείτε να
            μεγεθύνετε ή να σμικρύνετε όλη την εφαρμογή (<strong>60%–130%</strong>) ώστε να
            προσαρμόζεται άνετα σε κινητά, τάμπλετ ή διαδραστικούς πίνακες. Σε κινητά και τάμπλετ,
            το καλάθι εμφανίζεται κάτω από το πορτοφόλι για ευκολότερη χρήση.
          </li>
        </ul>
      </section>

      {/* 3. Settings Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
          <h3 className="mt-0 mb-2.5 flex items-center gap-2.5 text-[1.14rem] font-black text-[var(--ink)] sm:text-[1.2rem]">
            <span aria-hidden="true">👛</span>
            <span>Πορτοφόλι μαθητή &amp; Γρήγορη προσθήκη</span>
          </h3>
          <ul className="m-0 list-disc space-y-2 pl-6 text-[0.98rem] font-semibold leading-relaxed text-[var(--muted)]">
            <li>
              Χρησιμοποιήστε τα κουμπιά <strong>＋ / −</strong> στην καρτέλα{' '}
              <em>«Πορτοφόλι &amp; Κανόνες»</em> για να ορίσετε ποια κέρματα (0,10 €, 0,20 €, 0,50 €,
              1 €, 2 €) και χαρτονομίσματα (5 €–50 €) έχει ο μαθητής.
            </li>
            <li>
              <strong>Γρήγορη επεξεργασία από το κατάστημα (Βήμα 1):</strong> Στη δεξιά στήλη{' '}
              <em>«Το πορτοφόλι μου»</em>, πατήστε το κουμπί <strong>«＋»</strong> δίπλα στον τίτλο
              (ή <strong>«＋ Προσθήκη χρημάτων»</strong> όταν είναι άδειο) για να ανοίξει αμέσως το
              παράθυρο προσθήκης/αδειάσματος χρημάτων.
            </li>
            <li>
              <strong>Εμφάνιση συνόλου:</strong> Με το <em>«✓ Ναι»</em> φαίνεται έτοιμο το σύνολο.
              Με το <em>«Όχι (μετράει μόνος)»</em>, ο μαθητής εξασκείται στο Βήμα 3 να μετράει μόνος
              του τα χρήματά του.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
          <h3 className="mt-0 mb-2.5 flex items-center gap-2.5 text-[1.14rem] font-black text-[var(--ink)] sm:text-[1.2rem]">
            <span aria-hidden="true">💶</span>
            <span>Κανόνες πληρωμής &amp; Ρέστα ταμία</span>
          </h3>
          <ul className="m-0 list-disc space-y-2 pl-6 text-[0.98rem] font-semibold leading-relaxed text-[var(--muted)]">
            <li>
              <strong>Αν δώσει παραπάνω χρήματα:</strong> Επιλέξτε αν η εφαρμογή θα τον διορθώνει
              (ζητώντας το μικρότερο δυνατό ποσό από το πορτοφόλι του) ή θα δέχεται την πληρωμή για
              εξάσκηση σε μεγαλύτερα ρέστα.
            </li>
            <li>
              <strong>1η προσφορά ταμία (Βήμα 5):</strong> Ρυθμίστε αν ο ταμίας θα δίνει{' '}
              <em>τυχαία</em>, <em>πάντα σωστά</em> ή <em>πάντα λάθος</em> ρέστα.
            </li>
            <li>
              <strong>Κέρματα λεπτών:</strong> Ενεργοποιήστε ποια κέρματα (0,10 €, 0,20 €, 0,50 €)
              επιτρέπεται να χρησιμοποιεί ο ταμίας τόσο στα ρέστα όσο και στο{' '}
              <em>«Άλλο παράδειγμα ταμία»</em>.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
          <h3 className="mt-0 mb-2.5 flex items-center gap-2.5 text-[1.14rem] font-black text-[var(--ink)] sm:text-[1.2rem]">
            <span aria-hidden="true">📝</span>
            <span>Προϋπολογισμός &amp; Λίστα αγορών</span>
          </h3>
          <ul className="m-0 list-disc space-y-2 pl-6 text-[0.98rem] font-semibold leading-relaxed text-[var(--muted)]">
            <li>
              <strong>Όριο προϋπολογισμού:</strong> Όταν οριστεί στο{' '}
              <em>«Όσο έχει το πορτοφόλι»</em>, ο μαθητής βλέπει το όριο στο καλάθι του, ειδοποιείται
              με προειδοποίηση αν το ξεπεράσει και πρέπει να αφαιρέσει προϊόντα για να συνεχίσει.
            </li>
            <li>
              <strong>Λίστα αγορών:</strong> Ενεργοποιήστε την αποστολή, ανοίξτε τις κατηγορίες για
              να διαλέξετε ποσότητες ή πατήστε <strong>«🎲 Τυχαία λίστα»</strong> (προσαρμόζεται
              αυτόματα εντός προϋπολογισμού) και <strong>«✕ Καθαρισμός»</strong> για άδειασμα.
            </li>
            <li>
              Ο μαθητής βλέπει ζωντανά τη λίστα πάνω από τα ράφια και δεν μπορεί να προχωρήσει αν
              λείπουν είδη ή αν έχει βάλει επιπλέον.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
          <h3 className="mt-0 mb-2.5 flex items-center gap-2.5 text-[1.14rem] font-black text-[var(--ink)] sm:text-[1.2rem]">
            <span aria-hidden="true">🛒</span>
            <span>Κατηγορίες, Τιμές &amp; Δικά σας προϊόντα</span>
          </h3>
          <ul className="m-0 list-disc space-y-2 pl-6 text-[0.98rem] font-semibold leading-relaxed text-[var(--muted)]">
            <li>
              <strong>Αλλαγή τιμών &amp; διαθεσιμότητας:</strong> Ανοίξτε οποιαδήποτε κατηγορία με το
              βελάκι (▸) για να αλλάξετε την τιμή (ανά <strong>0,10 €</strong>, π.χ. 1,50 ή 2,30) ή
              να ενεργοποιήσετε/απενεργοποιήσετε ένα προϊόν, ή πατήστε{' '}
              <strong>«✕ Καθαρισμός»</strong> / <strong>«✓ Όλα»</strong> για μαζική διαχείριση της
              κατηγορίας. Οι κενές κατηγορίες δεν εμφανίζονται στον μαθητή.
            </li>
            <li>
              <strong>Νέες κατηγορίες προϊόντων (Google):</strong> Κάτω από τη λίστα, πατήστε{' '}
              <strong>«🏷️ Διαχείριση κατηγοριών»</strong> (απαιτεί σύνδεση με <strong>Google</strong>)
              για να φτιάξετε ή να διαγράψετε κατηγορίες (με επιβεβαίωση — τα τυχόν προϊόντα
              μεταφέρονται στα <em>«Άλλα προϊόντα»</em>). Μια νέα κενή κατηγορία φαίνεται στις
              ρυθμίσεις με κουμπί <strong>«＋ Προσθήκη προϊόντος εδώ»</strong>, ενώ μπορείτε να
              φτιάξετε κατηγορία και επί τόπου πατώντας <strong>«＋ Νέα κατηγορία»</strong>.
            </li>
            <li>
              <strong>Δημιουργία &amp; Επεξεργασία προϊόντων (Google):</strong> Πατήστε{' '}
              <strong>«➕ Δημιουργία προϊόντος»</strong> (απαιτεί σύνδεση με <strong>Google</strong>)
              για να προσθέσετε δικά σας προϊόντα, διαλέγοντας εικόνα από{' '}
              <strong>«🔍 Αυτόματη»</strong>, <strong>«💻 Υπολογιστής»</strong> ή{' '}
              <strong>«🔗 URL»</strong>. Στα δικά σας προϊόντα εμφανίζεται και το κουμπί{' '}
              <strong>«✏️»</strong> για επεξεργασία ονόματος, κατηγορίας, τιμής ή εικόνας.
            </li>
          </ul>
        </section>
      </div>

      {/* 4. Greek Speech Troubleshooting */}
      <section
        id="teacher-audio-help"
        className={`rounded-2xl border p-5 sm:p-6 ${
          showVoiceAlert
            ? 'border-[var(--warn-border)] bg-[var(--warn-bg)]'
            : 'border-[var(--line)] bg-[#f8f9fd]'
        }`}
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <h3 className="m-0 flex items-center gap-2.5 text-[1.14rem] font-black text-[var(--ink)] sm:text-[1.2rem]">
            <span aria-hidden="true">🔊</span>
            <span>Εκφώνηση &amp; Αν δεν ακούγονται τα ελληνικά</span>
          </h3>
          {showVoiceAlert && (
            <span className="text-[0.94rem] font-black text-[var(--warn-text)]">
              {voiceStatus === 'unsupported'
                ? '⚠️ Δεν υποστηρίζεται εκφώνηση σε αυτόν τον browser'
                : '⚠️ Δεν εντοπίστηκε ελληνική φωνή'}
            </span>
          )}
        </div>
        <p className="mt-0 mb-3 text-[0.98rem] font-semibold leading-relaxed text-[var(--muted)]">
          Η εφαρμογή διαθέτει κουμπί <strong>«🔊 Άκουσε τις οδηγίες»</strong>, εικονίδια{' '}
          <strong>«🔊»</strong> δίπλα σε μηνύματα και προαιρετική{' '}
          <strong>αυτόματη ανάγνωση</strong> από την καρτέλα <em>«🔊 Εκφώνηση»</em>. Η φωνή
          χρησιμοποιεί τις εγκατεστημένες ελληνικές φωνές της συσκευής. Αν δεν ακούγεται ήχος:
        </p>
        <ul className="m-0 list-disc space-y-2 pl-6 text-[0.96rem] font-semibold leading-relaxed text-[var(--muted)]">
          <li>
            <strong>Windows 10 / 11:</strong>{' '}
            <em>Ρυθμίσεις → Ώρα και γλώσσα → Ομιλία → Διαχείριση φωνών → Προσθήκη φωνών</em> και
            επιλέξτε <strong>Ελληνικά</strong>. Συνιστάται η χρήση <strong>Microsoft Edge</strong> ή{' '}
            <strong>Google Chrome</strong>.
          </li>
          <li>
            <strong>Mac / iPhone / iPad:</strong>{' '}
            <em>Ρυθμίσεις → Προσβασιμότητα → Εκφώνηση περιεχομένου → Φωνές → Ελληνικά</em> και
            κατεβάστε μια ελληνική φωνή (π.χ. <em>Melina</em> ή <em>Nikos</em>).
          </li>
          <li>
            <strong>Android / Chromebook:</strong>{' '}
            <em>Ρυθμίσεις → Προσβασιμότητα → Κείμενο σε ομιλία (Υπηρεσίες ομιλίας Google)</em> και
            επιλέξτε γλώσσα <strong>Ελληνικά</strong>.
          </li>
          <li>
            <strong>Έλεγχος ήχου &amp; browser:</strong> Βεβαιωθείτε ότι η καρτέλα ή η συσκευή δεν
            είναι σε σίγαση. Αν ανοίξατε τη σελίδα μέσα από εφαρμογή μηνυμάτων (π.χ. Viber/Messenger),
            ανοίξτε την στον κανονικό περιηγητή (Chrome, Edge ή Safari).
          </li>
        </ul>
      </section>

      {/* 5. Saving, Cloud Sync & Reset */}
      <section className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
        <h3 className="mt-0 mb-2 flex items-center gap-2.5 text-[1.12rem] font-black text-[var(--ink)] sm:text-[1.18rem]">
          <span aria-hidden="true">💾</span>
          <span>Αποθήκευση, Συγχρονισμός &amp; Επαναφορά</span>
        </h3>
        <ul className="m-0 list-disc space-y-1.5 pl-6 text-[0.98rem] font-semibold leading-relaxed text-[var(--muted)]">
          <li>
            <strong>Καμία τοπική αποθήκευση:</strong> Οι ρυθμίσεις (πορτοφόλι, κανόνες, λίστα
            αγορών, τιμές ενσωματωμένων προϊόντων, ζουμ και εκφώνηση) ισχύουν μόνο όσο είναι ανοιχτή
            η σελίδα και επανέρχονται στις αρχικές τιμές σε κάθε νέο άνοιγμα ή ανανέωση.
          </li>
          <li>
            <strong>Λογαριασμός Google:</strong> Όταν είστε συνδεδεμένοι με Google, τα δικά σας
            προϊόντα και οι κατηγορίες αποθηκεύονται στον λογαριασμό σας ώστε να παραμένουν διαθέσιμα
            μόλις συνδέεστε.
          </li>
          <li>
            <strong>«↺ Επαναφορά ρυθμίσεων»:</strong> Επαναφέρει το πορτοφόλι, τις τιμές των
            προϊόντων, τους κανόνες και τη λίστα αγορών στις αρχικές προεπιλογές (δεν διαγράφει τα
            προϊόντα και τις κατηγορίες που έχετε αποθηκεύσει στον λογαριασμό Google).
          </li>
        </ul>
        <div className="mt-4">
          <button
            type="button"
            onClick={onSwitchToSettings}
            className="min-h-[2.875rem] rounded-xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-5 py-2 text-[0.98rem] font-black text-[var(--brand-dark)] transition hover:bg-[#dce2ff]"
          >
            ← Μετάβαση στις Ρυθμίσεις
          </button>
        </div>
      </section>
    </div>
  );
}
