import static com.trackmywealth.backend.testsupport.CamtFixtures.*;
import java.nio.file.*;
public class Dump {
  public static void main(String[] a) throws Exception {
    Path out = Path.of(a[0]);
    Files.write(out.resolve("yuh-synthetic.pdf"), com.trackmywealth.backend.service.ShippedTemplateFixtures.yuhStatement());
    Files.write(out.resolve("camt053-synthetic.xml"), camt053("001.08").statement(IBAN, s -> s.entry(entry("2500.00", "CRDT", "2030-09-01").reference("R-1")).entry(entry("45.10", "DBIT", "2030-09-02").reference("R-2"))).bytes());
  }
}
