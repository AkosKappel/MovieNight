import { z } from 'zod'

// Zod would try out `eval`, which the content security policy forbids and the
// browser reports. Has to run before the first schema is made.
z.config({ jitless: true })
