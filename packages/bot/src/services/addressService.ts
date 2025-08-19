import { MyContext } from '../sessions/session';

export class AddressService {
  static addAddress(ctx: MyContext, address: string, name: string) {
    ctx.session.addresses.push({ address, name });
  }

  static deleteAddress(ctx: MyContext, address: string) {
    ctx.session.addresses = ctx.session.addresses.filter(a => a.address !== address);
  }

  static getAddresses(ctx: MyContext) {
    return ctx.session.addresses;
  }
}
