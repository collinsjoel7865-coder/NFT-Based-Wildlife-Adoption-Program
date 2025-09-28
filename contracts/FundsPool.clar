(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INSUFFICIENT-BALANCE u101)
(define-constant ERR-INVALID-AMOUNT u102)
(define-constant ERR-INVALID-PARTNER u103)
(define-constant ERR-INVALID-GOVERNANCE u104)
(define-constant ERR-INVALID-ORACLE u105)
(define-constant ERR-RELEASE-NOT-APPROVED u106)
(define-constant ERR-ALREADY-RELEASED u107)
(define-constant ERR-INVALID-TIMESTAMP u108)
(define-constant ERR-INVALID-PROPOSAL-ID u109)
(define-constant ERR-INVALID-SPECIES u110)
(define-constant ERR-INVALID-CURRENCY u111)
(define-constant ERR-INVALID-STATUS u112)
(define-constant ERR-MAX-RELEASES-EXCEEDED u113)
(define-constant ERR-INVALID-PERCENTAGE u114)
(define-constant ERR-INVALID-GRACE-PERIOD u115)
(define-constant ERR-INVALID-LOCATION u116)
(define-constant ERR-INVALID-REPORT-ID u117)
(define-constant ERR-INVALID-UPDATE-PARAM u118)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u119)
(define-constant ERR-INVALID-MIN-RELEASE u120)
(define-constant ERR-INVALID-MAX-RELEASE u121)
(define-constant ERR-RELEASE-UPDATE-NOT-ALLOWED u122)

(define-data-var next-release-id uint u0)
(define-data-var max-releases uint u1000)
(define-data-var release-fee uint u100)
(define-data-var governance-contract (optional principal) none)
(define-data-var oracle-contract (optional principal) none)
(define-data-var total-funds uint u0)
(define-data-var min-release-amount uint u100)
(define-data-var max-release-amount uint u1000000)
(define-data-var grace-period uint u144)

(define-map funds-pool
  { species: (string-utf8 50) }
  { balance: uint, last-deposit: uint, status: bool }
)

(define-map releases
  uint
  {
    amount: uint,
    partner: principal,
    proposal-id: uint,
    timestamp: uint,
    released: bool,
    species: (string-utf8 50),
    location: (string-utf8 100),
    currency: (string-utf8 20),
    report-id: uint
  }
)

(define-map release-updates
  uint
  {
    update-amount: uint,
    update-partner: principal,
    update-timestamp: uint,
    updater: principal
  }
)

(define-read-only (get-funds-balance (species (string-utf8 50)))
  (default-to u0 (get balance (map-get? funds-pool { species: species })))
)

(define-read-only (get-release (id uint))
  (map-get? releases id)
)

(define-read-only (get-release-updates (id uint))
  (map-get? release-updates id)
)

(define-read-only (get-total-funds)
  (var-get total-funds)
)

(define-private (validate-amount (amount uint))
  (if (and (> amount u0) (>= amount (var-get min-release-amount)) (<= amount (var-get max-release-amount)))
      (ok true)
      (err ERR-INVALID-AMOUNT))
)

(define-private (validate-partner (partner principal))
  (if (not (is-eq partner tx-sender))
      (ok true)
      (err ERR-INVALID-PARTNER))
)

(define-private (validate-species (species (string-utf8 50)))
  (if (and (> (len species) u0) (<= (len species) u50))
      (ok true)
      (err ERR-INVALID-SPECIES))
)

(define-private (validate-currency (currency (string-utf8 20)))
  (if (or (is-eq currency "STX") (is-eq currency "USD") (is-eq currency "BTC"))
      (ok true)
      (err ERR-INVALID-CURRENCY))
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-proposal-id (id uint))
  (if (> id u0)
      (ok true)
      (err ERR-INVALID-PROPOSAL-ID))
)

(define-private (validate-report-id (id uint))
  (if (> id u0)
      (ok true)
      (err ERR-INVALID-REPORT-ID))
)

(define-private (validate-grace-period (period uint))
  (if (<= period u1440)
      (ok true)
      (err ERR-INVALID-GRACE-PERIOD))
)

(define-private (validate-percentage (perc uint))
  (if (<= perc u100)
      (ok true)
      (err ERR-INVALID-PERCENTAGE))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-governance-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get governance-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set governance-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-oracle-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get oracle-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set oracle-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-min-release-amount (new-min uint))
  (begin
    (asserts! (> new-min u0) (err ERR-INVALID-MIN-RELEASE))
    (asserts! (is-some (var-get governance-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set min-release-amount new-min)
    (ok true)
  )
)

(define-public (set-max-release-amount (new-max uint))
  (begin
    (asserts! (> new-max (var-get min-release-amount)) (err ERR-INVALID-MAX-RELEASE))
    (asserts! (is-some (var-get governance-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set max-release-amount new-max)
    (ok true)
  )
)

(define-public (set-grace-period (new-period uint))
  (begin
    (try! (validate-grace-period new-period))
    (asserts! (is-some (var-get governance-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set grace-period new-period)
    (ok true)
  )
)

(define-public (deposit-funds (amount uint) (species (string-utf8 50)))
  (let ((current-balance (get-funds-balance species)))
    (try! (validate-amount amount))
    (try! (validate-species species))
    (try! (stx-transfer? amount tx-sender (as-contract tx-sender)))
    (map-set funds-pool { species: species }
      { balance: (+ current-balance amount), last-deposit: block-height, status: true })
    (var-set total-funds (+ (var-get total-funds) amount))
    (print { event: "funds-deposited", species: species, amount: amount })
    (ok true)
  )
)

(define-public (request-release
  (amount uint)
  (partner principal)
  (proposal-id uint)
  (species (string-utf8 50))
  (location (string-utf8 100))
  (currency (string-utf8 20))
  (report-id uint)
)
  (let (
        (next-id (var-get next-release-id))
        (gov (var-get governance-contract))
        (current-balance (get-funds-balance species))
      )
    (asserts! (< next-id (var-get max-releases)) (err ERR-MAX-RELEASES-EXCEEDED))
    (try! (validate-amount amount))
    (try! (validate-partner partner))
    (try! (validate-proposal-id proposal-id))
    (try! (validate-species species))
    (try! (validate-location location))
    (try! (validate-currency currency))
    (try! (validate-report-id report-id))
    (asserts! (>= current-balance amount) (err ERR-INSUFFICIENT-BALANCE))
    (asserts! (is-some gov) (err ERR-INVALID-GOVERNANCE))
    (map-set releases next-id
      {
        amount: amount,
        partner: partner,
        proposal-id: proposal-id,
        timestamp: block-height,
        released: false,
        species: species,
        location: location,
        currency: currency,
        report-id: report-id
      }
    )
    (var-set next-release-id (+ next-id u1))
    (print { event: "release-requested", id: next-id })
    (ok next-id)
  )
)

(define-public (approve-and-release (release-id uint))
  (let ((release (map-get? releases release-id))
        (gov (unwrap! (var-get governance-contract) (err ERR-INVALID-GOVERNANCE)))
        (oracle (unwrap! (var-get oracle-contract) (err ERR-INVALID-ORACLE)))
        (species (get species (unwrap! release (err ERR-ALREADY-RELEASED)))))
    (asserts! (is-eq tx-sender gov) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (get released (unwrap! release (err ERR-ALREADY-RELEASED)))) (err ERR-ALREADY-RELEASED))
    (let ((amount (get amount (unwrap! release (err ERR-ALREADY-RELEASED))))
          (partner (get partner (unwrap! release (err ERR-ALREADY-RELEASED))))
          (current-balance (get-funds-balance species)))
      (asserts! (>= current-balance amount) (err ERR-INSUFFICIENT-BALANCE))
      (as-contract (try! (stx-transfer? amount tx-sender partner)))
      (map-set funds-pool { species: species }
        { balance: (- current-balance amount), last-deposit: block-height, status: true })
      (var-set total-funds (- (var-get total-funds) amount))
      (map-set releases release-id
        (merge (unwrap! release (err ERR-ALREADY-RELEASED)) { released: true }))
      (print { event: "funds-released", id: release-id, amount: amount, partner: partner })
      (ok true)
    )
  )
)

(define-public (update-release (release-id uint) (update-amount uint) (update-partner principal))
  (let ((release (map-get? releases release-id)))
    (match release
      r
        (begin
          (asserts! (not (get released r)) (err ERR-RELEASE-UPDATE-NOT-ALLOWED))
          (try! (validate-amount update-amount))
          (try! (validate-partner update-partner))
          (map-set releases release-id
            (merge r { amount: update-amount, partner: update-partner, timestamp: block-height }))
          (map-set release-updates release-id
            {
              update-amount: update-amount,
              update-partner: update-partner,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "release-updated", id: release-id })
          (ok true)
        )
      (err ERR-ALREADY-RELEASED)
    )
  )
)

(define-public (get-release-count)
  (ok (var-get next-release-id))
)