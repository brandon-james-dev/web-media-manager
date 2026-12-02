import type { SyncDevice } from "@/modules/sync/models";
import { getDetectors } from "../lib/detectors";
import type { DeviceReadProgress } from "../lib/detectors/DeviceDetector";
import { mapUsbDevice, USB_DEVICE_FILTERS } from "../lib/usb";
import type { UsbDeviceInfo } from "@/core/contracts/UsbDeviceInfo";

export class DeviceScanner {
  async scan(
    root: FileSystemDirectoryHandle | undefined,
    usb?: UsbDeviceInfo,
    onProgress?: DeviceReadProgress
  ): Promise<SyncDevice> {
    for (const detector of await getDetectors()) {
      const device = await detector.detect(root, usb, onProgress);

      if (!device) {
        continue;
      }

      if (!usb) {
        usb = await this.tryGetUsbInfo();
      }

      if (usb) {
        device.usb = usb;
      }

      // An MTP device (a Zune) has no mountable filesystem, so there is no
      // root handle to attach; its library is read over the MTP session.
      if (root) {
        device.rootHandle = root;
      }

      return device;
    }

    throw new Error(`"${root?.name ?? "device"}" is not a supported device.`);
  }

  private async tryGetUsbInfo() {
    try {
      const usbDevice = await navigator.usb.requestDevice({
        filters: USB_DEVICE_FILTERS,
      });

      return mapUsbDevice(usbDevice);
    } catch {
      return undefined;
    }
  }
}
