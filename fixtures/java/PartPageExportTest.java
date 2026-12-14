// SAMPLE ONLY: a made-up "legacy" test, used by the Java to JavaScript demo.
import static org.junit.Assert.assertEquals;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;

public class PartPageExportTest {
    private WebDriver driver;

    @Before
    public void setUp() {
        driver = new ChromeDriver();
        driver.get("http://localhost:3000");
    }

    @Test
    public void showsPartName() throws InterruptedException {
        Thread.sleep(2000); // wait for the data to load
        WebElement name = driver.findElement(By.id("part-name"));
        assertEquals("Demo Bracket", name.getText());
    }

    @Test
    public void exportsThePart() throws InterruptedException {
        assertEquals("Ready", driver.findElement(By.id("status")).getText());
        driver.findElement(By.id("export")).click();
        Thread.sleep(1000);
        assertEquals("Exported", driver.findElement(By.id("status")).getText());
    }

    @After
    public void tearDown() {
        driver.quit();
    }
}
