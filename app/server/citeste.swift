// Citește textul dintr-o poză cu Vision, din macOS. Nu trimite nimic pe net.
// Utilizare: citeste <poza.jpg>  ->  JSON: [{"t": text, "c": încredere, "h": înălțimea rândului față de poză}]
import Foundation
import ImageIO
import Vision

guard CommandLine.arguments.count > 1,
      let sursa = CGImageSourceCreateWithURL(URL(fileURLWithPath: CommandLine.arguments[1]) as CFURL, nil),
      let poza = CGImageSourceCreateImageAtIndex(sursa, 0, nil) else {
    FileHandle.standardError.write("nu pot deschide poza\n".data(using: .utf8)!)
    exit(1)
}
let cerere = VNRecognizeTextRequest()
cerere.recognitionLevel = .accurate
cerere.usesLanguageCorrection = false
let limbi = (try? cerere.supportedRecognitionLanguages()) ?? []
cerere.recognitionLanguages = ["ro-RO", "en-US"].filter { limbi.contains($0) }
do {
    try VNImageRequestHandler(cgImage: poza).perform([cerere])
    let randuri = (cerere.results ?? []).compactMap { r -> [String: Any]? in
        guard let c = r.topCandidates(1).first else { return nil }
        return ["t": c.string, "c": Double(c.confidence), "h": Double(r.boundingBox.height)]
    }
    FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject: randuri))
} catch {
    FileHandle.standardError.write("\(error)\n".data(using: .utf8)!)
    exit(1)
}
